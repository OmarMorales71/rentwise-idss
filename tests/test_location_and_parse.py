import pytest

from api.parse import parse_listing
from rentwise.fit import location_satisfaction
from rentwise.preferences import Preference


@pytest.mark.parametrize("place, expected", [
    ("Austin, TX", 1.0), ("Dallas, TX", 0.5), ("TX", 1.0), ("CA", 0.0), ("Denver, CO", 0.0),
])
def test_location_satisfaction(place, expected):
    assert location_satisfaction("Austin", "TX", place) == expected


def test_location_needs_a_place():
    with pytest.raises(ValueError):
        Preference("location", weight=1.0)


def test_parse_listing_text():
    ad = ("Bright 2 bed / 1.5 bath apartment in Austin, TX. $1,650/month. 950 sq ft. "
          "In-unit washer and dryer, covered parking. Cats welcome, no dogs.")
    out = parse_listing(ad, {"TX": ["Austin", "Dallas"]})
    f = out["found"]
    assert (f["price"], f["square_feet"], f["bedrooms"], f["bathrooms"]) == (1650, 950, 2, 1.5)
    assert (f["cityname"], f["state"]) == ("Austin", "TX")
    assert f["cats_allowed"] is True and f["dogs_allowed"] is False
    assert {"amenity_washer_dryer", "amenity_parking"} <= set(f["amenities"])
    assert out["missing"] == []


def test_parse_listing_reports_missing_fields():
    out = parse_listing("Nice studio, call us!", {})
    assert out["found"]["bedrooms"] == 0
    assert set(out["missing"]) == {"price", "square_feet", "bathrooms", "cityname"}
