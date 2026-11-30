"""Prognosis: what the renter risks with each option of D2 (report, Chapters 2-3).

Before the renter acts, the IDSS describes the expected consequences of each
option open to them, in terms of the three utilities of the influence diagram:

  U1  financial protection     (lost by committing to an overpriced or unsuitable apartment)
  U2  opportunity preservation (lost by discarding a suitable apartment)
  U3  search effort            (spent on contacting advertisers and attending viewings)

The consequences are stated qualitatively, not computed as numerical
utilities. They are produced by explicit rules over the outcome of the
assessment (recommendation, rule, personal fit and price assessment), so the
prognosis uses no information that the assessment did not already use.
The prognosis also reports the uncertainty behind the consequences. It does
not predict landlord responses, application success, or the final agreed rent.
"""

from dataclasses import dataclass, field
from typing import Literal

from rentwise.fit import FitResult
from rentwise.preferences import criterion_label
from rentwise.price import PriceAssessment

Utility = Literal["U1", "U2", "U3"]
Action = Literal["pursue", "ask", "set_aside", "revise_preferences"]

UTILITY_NAMES = {
    "U1": "financial protection",
    "U2": "opportunity preservation",
    "U3": "search effort",
}

ACTION_LABELS = {
    "pursue": "Pursue it (contact the advertiser, arrange a viewing, or apply)",
    "ask": "Ask the advertiser for the missing information and assess again",
    "set_aside": "Set it aside",
    "revise_preferences": "Revise your preferences and assess again",
}

SCOPE_NOTE = ("The IDSS does not predict how the landlord will respond, whether an "
              "application will succeed, or the rent that would finally be agreed.")


@dataclass
class Consequence:
    utility: Utility
    text: str


@dataclass
class Option:
    action: Action
    consequences: list[Consequence] = field(default_factory=list)

    @property
    def label(self) -> str:
        return ACTION_LABELS[self.action]


@dataclass
class Prognosis:
    options: list[Option]
    uncertainty: list[str]
    scope: str = SCOPE_NOTE


def _names(criteria: list[str]) -> str:
    return ", ".join(criterion_label(c) for c in criteria)


# ---------------------------------------------------------------------------
# Option: pursue
# ---------------------------------------------------------------------------
def _pursue(recommendation: str, fit: FitResult, price: PriceAssessment,
            asking_rent: float) -> Option:
    c: list[Consequence] = []
    gap = price.gap(asking_rent)
    if fit.vetoes:
        c.append(Consequence("U1", "The apartment fails a criterion you declared non-negotiable "
                                   f"({_names(fit.vetoes)}): pursuing it means committing to "
                                   "something you said you would not accept."))
    if price.evidence_sufficient and price.position == "significantly_above":
        c.append(Consequence("U1", f"You would pay {gap:.0%} above the reference, more than "
                                   "almost all comparable listings deviate from theirs."))
    elif price.evidence_sufficient and price.position == "moderately_above":
        c.append(Consequence("U1", f"You would pay {gap:.0%} above the reference, more than a "
                                   "typical listing deviates from it."))
    elif not price.evidence_sufficient:
        c.append(Consequence("U1", "The asking rent cannot be checked against enough similar "
                                   "listings, so you may pay more than the market without "
                                   "knowing it."))
    if fit.score is not None and fit.limiting and not fit.vetoes:
        c.append(Consequence("U1", "The apartment falls short on "
                                   f"{_names([r.criterion for r in fit.limiting])}, so it "
                                   "matches your preferences only in part."))
    if fit.unverifiable:
        c.append(Consequence("U1", f"If {_names(fit.unverifiable)} turns out unfavourable, you "
                                   "may commit to an apartment that does not suit you."))
        c.append(Consequence("U3", "A viewing arranged before clarifying "
                                   f"{_names(fit.unverifiable)} may be wasted."))
    if recommendation == "Shortlist" and not c:
        c.append(Consequence("U1", "The asking rent is reasonable and the apartment fits your "
                                   "preferences: the data show no sign of overpricing or poor fit."))
    if recommendation == "Skip":
        c.append(Consequence("U3", "Contacting the advertiser and attending a viewing are "
                                   "likely to lead nowhere, given the evidence against the "
                                   "listing."))
    else:
        c.append(Consequence("U3", "Costs the effort of contacting the advertiser and "
                                   "attending a viewing."))
    return Option("pursue", c)


# ---------------------------------------------------------------------------
# Option: ask the advertiser (only when something could not be verified)
# ---------------------------------------------------------------------------
def _ask(fit: FitResult) -> Option | None:
    if not fit.unverifiable:
        return None
    missing = _names(fit.unverifiable)
    return Option("ask", [
        Consequence("U3", f"Costs little effort: one message asking about {missing}."),
        Consequence("U1", "Resolves the doubt before you commit to anything."),
        Consequence("U2", "Keeps the listing open while the doubt is resolved; with the "
                          "answer, the listing can be assessed again."),
    ])


# ---------------------------------------------------------------------------
# Option: set aside
# ---------------------------------------------------------------------------
def _set_aside(recommendation: str, rule: str, fit: FitResult) -> Option:
    c = [Consequence("U3", "Saves the effort of contacting the advertiser and attending a "
                           "viewing, for better candidates."),
         Consequence("U1", "No financial exposure to this listing.")]
    if recommendation == "Shortlist":
        c.append(Consequence("U2", "The assessment found the listing suitable: setting it "
                                   "aside gives up a good candidate, and good listings are "
                                   "taken quickly."))
    elif recommendation == "Review":
        c.append(Consequence("U2", "The listing may turn out suitable once the doubts are "
                                   "resolved: setting it aside now may lose it."))
    elif rule == "R1":
        c.append(Consequence("U2", "Little is lost: the listing fails a criterion you declared "
                                   "non-negotiable."))
    else:
        c.append(Consequence("U2", "Little is lost according to the data, although the "
                                   "apartment may be better than its advertisement suggests."))
    return Option("set_aside", c)


# ---------------------------------------------------------------------------
# Option: revise the preferences (D1 again), when they decided the outcome
# ---------------------------------------------------------------------------
def _revise(rule: str, fit: FitResult) -> Option | None:
    if fit.vetoes:
        reason = f"a non-negotiable criterion ({_names(fit.vetoes)})"
    elif fit.score is not None and fit.limiting and rule in ("R2", "R3"):
        reason = f"your preferences on {_names([r.criterion for r in fit.limiting])}"
    else:
        return None
    return Option("revise_preferences", [
        Consequence("U2", f"The outcome depends on {reason}. If it matters less to you than "
                          "stated, lowering its weight may keep a suitable listing in the "
                          "search."),
        Consequence("U1", "Lowering a requirement also accepts apartments that meet it less "
                          "well."),
    ])


# ---------------------------------------------------------------------------
# Uncertainty
# ---------------------------------------------------------------------------
def _uncertainty(fit: FitResult, price: PriceAssessment) -> list[str]:
    notes = []
    if not price.evidence_sufficient:
        notes.append("Too few or too dissimilar comparable listings: the price could not "
                     "be judged.")
    elif price.level == "state":
        notes.append("The comparable listings come from the state, not the city: the "
                     "reference is less precise.")
    if fit.unverifiable:
        notes.append(f"The listing does not state {_names(fit.unverifiable)}.")
    notes.append("The reference describes historical asking rents (2018-2019), not current "
                 "or agreed rents.")
    notes.append("The condition of the building, the neighbourhood, and the landlord are "
                 "described neither by the listing nor by the data.")
    return notes


def prognosis(recommendation: str, rule: str, fit: FitResult, price: PriceAssessment,
              asking_rent: float) -> Prognosis:
    """Expected consequences of each option of D2, and the uncertainty behind them."""
    options = [_pursue(recommendation, fit, price, asking_rent), _ask(fit),
               _set_aside(recommendation, rule, fit), _revise(rule, fit)]
    return Prognosis([o for o in options if o is not None], _uncertainty(fit, price))
