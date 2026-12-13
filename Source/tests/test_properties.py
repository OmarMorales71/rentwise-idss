"""Properties of the complete system: monotonicity, invariance and robustness.

There is no labelled "correct" recommendation, but some relations between two
assessments must hold whatever the right answer is. They are checked on real
listings of the dataset, each with a random renter, through the same entry
point as the interface (rentwise.assess). Needs the clean dataset; skipped
when it is missing (build it with: uv run python scripts/clean_dataset.py).
"""

import math

import numpy as np
import pytest

from rentwise import RidgeKnnPriceAssessor, assess
from rentwise.data import CLEAN_CSV, load_listings
from rentwise.fit import (bathrooms_satisfaction, bedrooms_satisfaction, budget_satisfaction,
                          personal_fit, square_feet_satisfaction)
from rentwise.preferences import AMENITY_CRITERIA, Listing, Preference

needs_data = pytest.mark.skipif(not CLEAN_CSV.exists(), reason="clean dataset not built")
RANK = {"Skip": 0, "Review": 1, "Shortlist": 2}
N_CASES = 80


# --- Satisfaction functions (no data needed) -------------------------------------

@pytest.mark.parametrize("fn, target", [(bedrooms_satisfaction, 2), (bathrooms_satisfaction, 1.5),
                                        (square_feet_satisfaction, 900)])
def test_at_least_satisfaction_is_bounded_and_non_decreasing(fn, target):
    values = np.linspace(0, target * 2, 200)
    s = [fn(v, target) for v in values]
    assert all(0.0 <= x <= 1.0 for x in s)
    assert all(a <= b for a, b in zip(s, s[1:]))


def test_budget_satisfaction_is_bounded_and_non_increasing_in_rent():
    s = [budget_satisfaction(p, 1500) for p in np.linspace(500, 2500, 200)]
    assert all(0.0 <= x <= 1.0 for x in s)
    assert all(a >= b for a, b in zip(s, s[1:]))


def test_fit_is_invariant_to_the_scale_of_the_weights():
    listing = Listing(1400, 800, 2, 1.0, "Austin", "TX", {"amenity_pool"}, True, None)
    prefs = [Preference("budget", 1300, 0.8), Preference("square_feet", 900, 0.6),
             Preference("amenity_pool", weight=0.4), Preference("dogs", weight=0.3)]
    half = [Preference(p.criterion, p.target, p.weight / 2) for p in prefs]
    assert math.isclose(personal_fit(listing, prefs).score, personal_fit(listing, half).score)


# --- Complete system on real listings ---------------------------------------------

@pytest.fixture(scope="module")
def system():
    return RidgeKnnPriceAssessor(load_listings())


@pytest.fixture(scope="module")
def cases():
    """Real listings, each with a random renter (seeded)."""
    rng = np.random.default_rng(7)
    rows = load_listings().sample(N_CASES, random_state=7)
    out = []
    for _, row in rows.iterrows():
        listing = Listing.from_row(row)
        prefs = [
            Preference("budget", float(row.price * rng.uniform(0.8, 1.3)),
                       float(rng.choice([0.6, 0.8, 1.0]))),
            Preference("bedrooms", int(max(0, row.bedrooms + rng.integers(-1, 2))),
                       float(rng.uniform(0.2, 1.0))),
            Preference("square_feet", float(row.square_feet * rng.uniform(0.8, 1.2)),
                       float(rng.uniform(0.2, 0.9))),
        ]
        for amenity in rng.choice(AMENITY_CRITERIA, size=2, replace=False):
            prefs.append(Preference(str(amenity), weight=float(rng.uniform(0.2, 0.9))))
        if rng.random() < 0.3:
            prefs.append(Preference("dogs", weight=1.0))
        out.append((listing, prefs))
    return out


def with_price(listing: Listing, price: float) -> Listing:
    return Listing(price, listing.square_feet, listing.bedrooms, listing.bathrooms,
                   listing.cityname, listing.state, listing.amenities,
                   listing.cats_allowed, listing.dogs_allowed)


@needs_data
def test_a_higher_asking_rent_never_improves_the_recommendation(system, cases):
    for listing, prefs in cases:
        ranks = [RANK[assess(with_price(listing, listing.price * f), prefs, system).recommendation]
                 for f in (0.7, 0.9, 1.0, 1.15, 1.4, 1.8)]
        assert all(a >= b for a, b in zip(ranks, ranks[1:])), (listing, prefs, ranks)


@needs_data
def test_a_higher_budget_never_worsens_the_recommendation(system, cases):
    for listing, prefs in cases:
        budget = next(p for p in prefs if p.criterion == "budget")
        ranks = []
        for f in (0.7, 0.9, 1.0, 1.2, 1.5):
            changed = [Preference("budget", budget.target * f, budget.weight) if p is budget else p
                       for p in prefs]
            ranks.append(RANK[assess(listing, changed, system).recommendation])
        assert all(a <= b for a, b in zip(ranks, ranks[1:])), (listing, prefs, ranks)


@needs_data
def test_learning_that_a_wanted_feature_is_present_never_hurts(system, cases):
    """Replacing 'not stated' by 'yes' (amenity list, pet policy) never lowers the class."""
    for listing, prefs in cases:
        wanted = {p.criterion for p in prefs}
        known = Listing(listing.price, listing.square_feet, listing.bedrooms, listing.bathrooms,
                        listing.cityname, listing.state,
                        wanted & set(AMENITY_CRITERIA)
                        if listing.amenities is None else listing.amenities,
                        True if listing.cats_allowed is None else listing.cats_allowed,
                        True if listing.dogs_allowed is None else listing.dogs_allowed)
        before = RANK[assess(listing, prefs, system).recommendation]
        after = RANK[assess(known, prefs, system).recommendation]
        assert after >= before, (listing, prefs)


# --- Robustness: unusual but valid inputs ---------------------------------------------

@needs_data
def test_unknown_city_and_state_gives_review_without_price_judgement(system):
    listing = Listing(1500, 900, 2, 1.0, "Nowhere", "ZZ")
    result = assess(listing, [Preference("budget", 2000, 0.6)], system)
    assert result.price.level == "none" and not result.price.evidence_sufficient
    assert result.price.position is None and math.isfinite(result.price.reference_rent)
    assert result.recommendation == "Review"


@needs_data
def test_no_preferences_gives_review(system):
    result = assess(Listing(1500, 900, 2, 1.0, "Austin", "TX"), [], system)
    assert result.fit.score is None and result.recommendation == "Review"


@needs_data
@pytest.mark.parametrize("listing", [
    Listing(300, 150, 0, 1.0, "Austin", "TX"),          # studio at the bottom of the data
    Listing(15000, 6000, 6, 5.0, "Austin", "TX"),       # beyond the largest listings
    Listing(1500, 900, 2, 1.0, "Austin", "TX", amenities=set(), cats_allowed=False,
            dogs_allowed=False),                         # everything stated as missing
])
def test_extreme_listings_are_assessed_without_error(system, listing):
    result = assess(listing, [Preference("budget", 1500, 0.7), Preference("bedrooms", 2, 0.5)],
                    system)
    assert result.recommendation in RANK
    assert math.isfinite(result.price.reference_rent) and result.price.reference_rent > 0
    assert result.prognosis is not None
