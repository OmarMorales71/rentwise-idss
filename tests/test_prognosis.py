from rentwise.assess import assess
from rentwise.preferences import Listing, Preference
from rentwise.price import PriceAssessment
from rentwise.prognosis import SCOPE_NOTE


class StubPriceAssessor:
    def __init__(self, position="in_line", sufficient=True, reference=1500.0, level="city"):
        self.result = PriceAssessment(reference, position if sufficient else None, 10,
                                      sufficient, level=level)

    def assess(self, listing):
        return self.result


def listing(**overrides) -> Listing:
    values = dict(price=1500, square_feet=900, bedrooms=2, bathrooms=1.0,
                  cityname="Austin", state="TX", amenities={"amenity_parking"},
                  cats_allowed=True, dogs_allowed=True)
    values.update(overrides)
    return Listing(**values)


GOOD = [Preference("budget", 2000, 0.7), Preference("bedrooms", 2, 0.5)]


def actions(result) -> list[str]:
    return [o.action for o in result.prognosis.options]


def option(result, action):
    return next(o for o in result.prognosis.options if o.action == action)


def texts(opt, utility=None) -> str:
    return " ".join(c.text for c in opt.consequences if utility in (None, c.utility))


def test_shortlist_offers_pursue_and_set_aside_only():
    result = assess(listing(), GOOD, StubPriceAssessor())
    assert result.recommendation == "Shortlist"
    assert actions(result) == ["pursue", "set_aside"]
    assert "good candidate" in texts(option(result, "set_aside"), "U2")
    assert "no sign of overpricing" in texts(option(result, "pursue"), "U1")


def test_unstated_pet_policy_offers_asking_the_advertiser():
    result = assess(listing(dogs_allowed=None), GOOD + [Preference("dogs", weight=1.0)],
                    StubPriceAssessor())
    assert result.recommendation == "Review"
    assert actions(result) == ["pursue", "ask", "set_aside"]
    assert "dogs allowed" in texts(option(result, "ask"), "U3")
    assert "wasted" in texts(option(result, "pursue"), "U3")
    assert "may lose it" in texts(option(result, "set_aside"), "U2")
    assert any("dogs allowed" in note for note in result.prognosis.uncertainty)


def test_veto_explains_the_failed_criterion_and_offers_revision():
    result = assess(listing(price=2600), [Preference("budget", 2000, 1.0)], StubPriceAssessor())
    assert result.rule == "R1"
    assert "non-negotiable" in texts(option(result, "pursue"), "U1")
    assert "Little is lost" in texts(option(result, "set_aside"), "U2")
    assert "revise_preferences" in actions(result)


def test_significantly_above_reports_the_gap():
    result = assess(listing(price=2400), GOOD, StubPriceAssessor("significantly_above"))
    assert result.rule == "R2"
    assert "60% above the reference" in texts(option(result, "pursue"), "U1")


def test_insufficient_evidence_is_reported():
    result = assess(listing(), GOOD, StubPriceAssessor(sufficient=False))
    assert "cannot be checked" in texts(option(result, "pursue"), "U1")
    assert any("could not be judged" in note for note in result.prognosis.uncertainty)


def test_state_level_evidence_is_reported():
    result = assess(listing(), GOOD, StubPriceAssessor(level="state"))
    assert any("from the state" in note for note in result.prognosis.uncertainty)


def test_every_option_has_consequences_and_the_scope_note():
    cases = [
        (listing(), GOOD, StubPriceAssessor()),
        (listing(dogs_allowed=None), GOOD + [Preference("dogs", weight=1.0)], StubPriceAssessor()),
        (listing(price=2600), [Preference("budget", 2000, 1.0)], StubPriceAssessor()),
        (listing(), GOOD, StubPriceAssessor("moderately_above")),
        (listing(), GOOD, StubPriceAssessor(sufficient=False)),
    ]
    for args in cases:
        result = assess(*args)
        assert result.prognosis.scope == SCOPE_NOTE
        assert len(result.prognosis.uncertainty) >= 2
        for opt in result.prognosis.options:
            assert opt.consequences
            assert {c.utility for c in opt.consequences} <= {"U1", "U2", "U3"}
