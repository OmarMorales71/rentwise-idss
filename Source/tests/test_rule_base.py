"""Verification of the rule base (R1-R4) over its whole input space.

The rules only see an abstract state of the assessment: whether a
non-negotiable criterion fails (veto) or cannot be verified, whether the price
evidence is sufficient, the price position, and the personal-fit band. Every
combination of these is enumerated, including the fit thresholds themselves,
and the properties below are checked on each one. They are stated
declaratively, from the report (Chapter 2), not by re-running the rules in
order, so that they check the implementation against the specification:

- completeness: every state gets exactly one class and one rule, and the rule
  agrees with the class (R1, R2 -> Skip; R3 -> Review; R4 -> Shortlist);
- Shortlist if and only if nothing is wrong or unknown;
- Skip if and only if there is firm negative evidence;
- the two safety properties of opportunity preservation (U2);
- every rule and every class can be reached (no dead rule).
"""

import itertools

import pytest

from rentwise import config
from rentwise.fit import CriterionResult, FitResult
from rentwise.price import PriceAssessment
from rentwise.rules import recommend

POSITIONS = ["below", "in_line", "moderately_above", "significantly_above"]
FIT_SCORES = [None, 0.0, 0.2, config.FIT_VERY_LOW - 1e-9, config.FIT_VERY_LOW, 0.55,
              config.FIT_GOOD - 1e-9, config.FIT_GOOD, 0.85, 1.0]
EVIDENCE = ["sufficient", "too_few", "too_dissimilar"]
CLASS_OF_RULE = {"R1": "Skip", "R2": "Skip", "R3": "Review", "R4": "Shortlist"}


def make_fit(score, veto: bool, unverifiable_nn: bool) -> FitResult:
    breakdown = [CriterionResult("bedrooms", 0.5, False, 1.0)]
    vetoes = []
    if veto:
        breakdown.append(CriterionResult("budget", 1.0, True, 0.4))
        vetoes.append("budget")
    if unverifiable_nn:
        breakdown.append(CriterionResult("dogs", 1.0, True, None))
    return FitResult(score=score, breakdown=breakdown,
                     unverifiable=["dogs"] if unverifiable_nn else [], vetoes=vetoes)


def make_price(evidence: str, position: str) -> PriceAssessment:
    if evidence == "sufficient":
        return PriceAssessment(1500.0, position, config.KNN_K, True, mean_distance=0.3)
    if evidence == "too_few":
        return PriceAssessment(1500.0, None, 4, False, mean_distance=0.3)
    return PriceAssessment(1500.0, None, config.KNN_K, False,
                           mean_distance=config.MAX_MEAN_DISTANCE + 1)


STATES = [dict(veto=v, unverifiable_nn=u, evidence=e, position=p, score=s)
          for v, u, e, p, s in itertools.product([False, True], [False, True], EVIDENCE,
                                                  POSITIONS, FIT_SCORES)]


def run(state):
    fit = make_fit(state["score"], state["veto"], state["unverifiable_nn"])
    price = make_price(state["evidence"], state["position"])
    return recommend(fit, price, asking_rent=1600.0)


def good_fit(s):
    return s["score"] is not None and s["score"] >= config.FIT_GOOD


def very_low_fit(s):
    return s["score"] is not None and s["score"] < config.FIT_VERY_LOW


def sufficient(s):
    return s["evidence"] == "sufficient"


@pytest.mark.parametrize("state", STATES)
def test_rule_base_properties(state):
    rec, rule, reasons = run(state)

    # Completeness and consistency.
    assert rule in CLASS_OF_RULE and rec == CLASS_OF_RULE[rule]
    assert reasons and reasons[0].startswith(rule + ":")

    # Shortlist <=> no failure, nothing unknown, reasonable price, good fit.
    shortlist_conditions = (not state["veto"] and not state["unverifiable_nn"]
                            and sufficient(state)
                            and state["position"] in ("below", "in_line")
                            and good_fit(state))
    assert (rec == "Shortlist") == shortlist_conditions

    # Skip <=> firm negative evidence.
    skip_conditions = (state["veto"] or very_low_fit(state)
                       or (sufficient(state) and state["position"] == "significantly_above"))
    assert (rec == "Skip") == skip_conditions

    # Precedence: a failed non-negotiable criterion always decides (R1).
    if state["veto"]:
        assert rule == "R1"

    # Safety (U2): insufficient evidence never causes a price-based Skip, and an
    # unverifiable non-negotiable criterion never causes a Skip.
    if not state["veto"] and not very_low_fit(state):
        if not sufficient(state):
            assert rec != "Skip"
        overpriced = sufficient(state) and state["position"] == "significantly_above"
        if state["unverifiable_nn"] and not overpriced:
            assert rec != "Skip"


def test_every_rule_and_class_is_reachable():
    outcomes = {run(s)[:2] for s in STATES}
    assert {rule for _, rule in outcomes} == {"R1", "R2", "R3", "R4"}
    assert {rec for rec, _ in outcomes} == {"Shortlist", "Review", "Skip"}


def test_fit_thresholds_are_inclusive_as_specified():
    base = dict(veto=False, unverifiable_nn=False, evidence="sufficient", position="in_line")
    assert run({**base, "score": config.FIT_GOOD})[0] == "Shortlist"
    assert run({**base, "score": config.FIT_GOOD - 1e-9})[0] == "Review"
    assert run({**base, "score": config.FIT_VERY_LOW})[0] == "Review"
    assert run({**base, "score": config.FIT_VERY_LOW - 1e-9})[0] == "Skip"
