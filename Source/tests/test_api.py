"""HTTP API: shapes and consistency with assess()."""

import pytest
from fastapi.testclient import TestClient

from api.main import app

client = TestClient(app)


@pytest.fixture(scope="module")
def cases():
    r = client.get("/api/use-cases")
    assert r.status_code == 200
    return r.json()


def test_meta():
    m = client.get("/api/meta").json()
    assert "TX" in m["states"] and any(c["city"] == "Houston" for c in m["states"]["TX"])
    assert len(m["amenities"]) == 27


def test_use_cases_match_report(cases, ):
    assert [c["id"] for c in cases] == ["UC1", "UC2", "UC3", "UC4", "UC5"]


@pytest.mark.parametrize("uc,expected", [("UC1", "Shortlist"), ("UC3", "Skip"), ("UC5", "Review")])
def test_assess_use_cases(cases, uc, expected):
    step = next(c for c in cases if c["id"] == uc)["steps"][0]
    r = client.post("/api/assess", json=step)
    assert r.status_code == 200
    body = r.json()
    assert body["recommendation"] in {"Shortlist", "Review", "Skip"}
    d = body["price"]["drivers"]
    assert abs(d["baseline_rent"] + sum(i["effect_usd"] for i in d["items"]) - d["reference_rent"]) < 1e-6
    assert body["summary"]


def test_compare(cases):
    s = [c["steps"][0] for c in cases[:3]]
    r = client.post("/api/compare", json={"listings": [x["listing"] for x in s],
                                         "preferences": s[0]["preferences"]})
    assert r.status_code == 200 and len(r.json()) == 3


def test_invalid_input():
    bad = {"listing": {"price": 1000, "square_feet": 800, "bedrooms": 1, "bathrooms": 1,
                       "cityname": "Houston", "state": "TX", "amenities": ["amenity_moat"]}}
    assert client.post("/api/assess", json=bad).status_code == 422
    bad["listing"]["amenities"] = None
    bad["preferences"] = [{"criterion": "budget"}]
    assert client.post("/api/assess", json=bad).status_code == 422


def test_market():
    m = client.get("/api/market", params={"state": "TX", "city": "Houston"}).json()
    assert m["scope"] == "city" and m["n"] > 0 and m["histogram"]["counts"]
    assert client.get("/api/market", params={"state": "ZZ"}).status_code == 404
