import pytest

from rentwise import RidgeKnnPriceAssessor, assess
from rentwise.data import load_listings
from rentwise.examples import USE_CASES
from rentwise.explain import comparables_summary, plain_summary, price_drivers

STEPS = [s for uc in USE_CASES for s in uc.steps]


@pytest.fixture(scope="module")
def assessor():
    return RidgeKnnPriceAssessor(load_listings())


@pytest.mark.parametrize("step", STEPS, ids=lambda s: s.label)
def test_price_drivers_add_up_to_reference(assessor, step):
    d = price_drivers(assessor, step.listing)
    assert d.reference_rent == pytest.approx(assessor.reference_rent(step.listing), rel=1e-9)
    assert d.baseline_rent + d.drivers["effect_usd"].sum() == pytest.approx(d.reference_rent)
    assert set(d.drivers["feature"]) == {"Floor area", "Bedrooms", "Bathrooms", "City", "State"}


@pytest.mark.parametrize("step", STEPS, ids=lambda s: s.label)
def test_plain_summary_and_comparables(assessor, step):
    result = assess(step.listing, step.preferences, assessor)
    summary = plain_summary(result, step.listing)
    assert 1 <= len(summary) <= 4 and all(s.endswith(".") for s in summary)
    info = comparables_summary(result.price.comparables, step.listing)
    if result.price.n_comparables:
        assert info["low"] <= info["median"] <= info["high"]
