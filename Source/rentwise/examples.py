"""Use cases of the report (Chapter 8), shared by the demo presets of the app
and by scripts/run_use_cases.py, so that both use exactly the same inputs.

Each use case is a sequence of steps. A step is one assessment: the first is
the renter's initial input, later steps repeat the assessment after the
renter acted on it (asked the advertiser, revised the preferences).
"""

from dataclasses import dataclass, replace

from rentwise.preferences import Listing, Preference


@dataclass
class Step:
    label: str
    listing: Listing
    preferences: list[Preference]


@dataclass
class UseCase:
    id: str
    name: str
    steps: list[Step]


# UC1: a good listing at a fair rent.
_uc1_listing = Listing(price=1200, square_feet=950, bedrooms=2, bathrooms=2.0,
                       cityname="Houston", state="TX",
                       amenities={"amenity_parking", "amenity_pool", "amenity_gym"},
                       cats_allowed=True, dogs_allowed=True)
_uc1_prefs = [Preference("budget", 1400, 0.8), Preference("square_feet", 900, 0.5),
              Preference("bedrooms", 2, 1.0), Preference("bathrooms", 1.5, 0.3),
              Preference("amenity_parking", weight=0.6), Preference("amenity_pool", weight=0.3)]

# UC2: the listing does not state its pet policy; the renter has a dog.
_uc2_listing = Listing(price=1450, square_feet=700, bedrooms=1, bathrooms=1.0,
                       cityname="Denver", state="CO",
                       amenities={"amenity_gym", "amenity_parking", "amenity_washer_dryer"},
                       cats_allowed=None, dogs_allowed=None)
_uc2_prefs = [Preference("budget", 1600, 0.7), Preference("square_feet", 650, 0.4),
              Preference("bedrooms", 1, 0.6), Preference("amenity_washer_dryer", weight=0.5),
              Preference("dogs", weight=1.0)]

# UC3: a good fit for the renter, but far above the market.
_uc3_listing = Listing(price=3800, square_feet=650, bedrooms=1, bathrooms=1.0,
                       cityname="Boston", state="MA",
                       amenities={"amenity_gym", "amenity_elevator", "amenity_doorman"},
                       cats_allowed=True, dogs_allowed=False)
_uc3_prefs = [Preference("budget", 4000, 0.6), Preference("square_feet", 600, 0.4),
              Preference("bedrooms", 1, 0.5), Preference("amenity_gym", weight=0.4)]

# UC4: over a non-negotiable budget; the renter then relaxes it.
_uc4_listing = Listing(price=2600, square_feet=1000, bedrooms=2, bathrooms=2.0,
                       cityname="San Diego", state="CA",
                       amenities={"amenity_parking", "amenity_washer_dryer"},
                       cats_allowed=True, dogs_allowed=True)
_uc4_prefs = [Preference("budget", 2200, 1.0), Preference("square_feet", 900, 0.5),
              Preference("bedrooms", 2, 0.8), Preference("bathrooms", 1.0, 0.3),
              Preference("amenity_washer_dryer", weight=0.7)]

# UC5: an unusual apartment for its city: too little comparable evidence.
_uc5_listing = Listing(price=7900, square_feet=2000, bedrooms=4, bathrooms=2.5,
                       cityname="Hoboken", state="NJ",
                       amenities={"amenity_parking", "amenity_washer_dryer", "amenity_dishwasher"},
                       cats_allowed=True, dogs_allowed=True)
_uc5_prefs = [Preference("budget", 8000, 0.7), Preference("square_feet", 1800, 0.5),
              Preference("bedrooms", 4, 1.0), Preference("bathrooms", 2.0, 0.4)]


def _with_weight(prefs: list[Preference], criterion: str, weight: float) -> list[Preference]:
    return [replace(p, weight=weight) if p.criterion == criterion else p for p in prefs]


USE_CASES = [
    UseCase("UC1", "A good listing at a fair rent", [
        Step("Initial assessment", _uc1_listing, _uc1_prefs),
    ]),
    UseCase("UC2", "Unstated pet policy: ask the advertiser", [
        Step("Initial assessment (pet policy not stated)", _uc2_listing, _uc2_prefs),
        Step("After asking: dogs allowed", replace(_uc2_listing, dogs_allowed=True), _uc2_prefs),
        Step("After asking: dogs not allowed", replace(_uc2_listing, dogs_allowed=False), _uc2_prefs),
    ]),
    UseCase("UC3", "Good fit, but far above the market", [
        Step("Initial assessment", _uc3_listing, _uc3_prefs),
    ]),
    UseCase("UC4", "Over a non-negotiable budget: revise the preferences", [
        Step("Initial assessment (budget non-negotiable)", _uc4_listing, _uc4_prefs),
        Step("After revising: budget weight 0.8", _uc4_listing,
             _with_weight(_uc4_prefs, "budget", 0.8)),
    ]),
    UseCase("UC5", "Unusual apartment: insufficient comparable evidence", [
        Step("Initial assessment", _uc5_listing, _uc5_prefs),
    ]),
]
