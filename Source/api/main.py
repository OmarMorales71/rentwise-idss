"""RentWise HTTP API: a thin JSON layer over `rentwise.assess()`.

Run from the `Source/` directory:  uv run uvicorn api.main:app --port 8000

No decision logic lives here. Every recommendation comes from one call to
`assess()`; this module only converts inputs and outputs to JSON and adds the
explanations of `rentwise.explain` and a few dataset statistics for the UI.
"""

from functools import lru_cache
from typing import Literal

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from rentwise import Listing, Preference, RidgeKnnPriceAssessor, assess, config
from rentwise.data import load_listings
from rentwise.examples import USE_CASES
from rentwise.explain import comparables_summary, plain_summary, price_drivers
from rentwise.preferences import (
    AMENITY_CRITERIA, NUMERIC_CRITERIA, PET_CRITERIA, criterion_label,
)
from rentwise.prognosis import ACTION_LABELS, UTILITY_NAMES

from api.parse import fetch_text, parse_listing

DATA_CAVEAT = ("Reference rents come from 2019 US asking rents (UCI Apartment for Rent "
               "Classified). They are not current market rents or agreed prices.")
MAX_COMPARE = 4

app = FastAPI(title="RentWise API", version="1.0",
              description="Intelligent decision support for renters: assess one listing "
                          "against your preferences and the 2019 rental market.")


# ---------------------------------------------------------------------------
# Models fitted once per process
# ---------------------------------------------------------------------------
@lru_cache(maxsize=1)
def listings() -> pd.DataFrame:
    return load_listings()


@lru_cache(maxsize=1)
def assessor() -> RidgeKnnPriceAssessor:
    return RidgeKnnPriceAssessor(listings())


@app.on_event("startup")
def warm_up() -> None:
    # Fit once before serving: lru_cache is not locked, so parallel first
    # requests would otherwise each fit the models at the same time.
    # Also precompute the training mean used by the price-driver explanation.
    price_drivers(assessor(), Listing(price=1000, square_feet=800, bedrooms=2, bathrooms=1,
                                      cityname="Houston", state="TX"))


# ---------------------------------------------------------------------------
# Request / response schemas
# ---------------------------------------------------------------------------
class ListingIn(BaseModel):
    price: float = Field(gt=0)
    square_feet: float = Field(gt=0)
    bedrooms: int = Field(ge=0)
    bathrooms: float = Field(ge=0)
    cityname: str
    state: str
    amenities: list[str] | None = None   # None = the ad has no amenity list
    cats_allowed: bool | None = None
    dogs_allowed: bool | None = None

    def to_listing(self) -> Listing:
        unknown = set(self.amenities or []) - set(AMENITY_CRITERIA)
        if unknown:
            raise HTTPException(422, f"Unknown amenities: {sorted(unknown)}")
        return Listing(
            price=self.price, square_feet=self.square_feet, bedrooms=self.bedrooms,
            bathrooms=self.bathrooms, cityname=self.cityname, state=self.state,
            amenities=None if self.amenities is None else set(self.amenities),
            cats_allowed=self.cats_allowed, dogs_allowed=self.dogs_allowed)

    @classmethod
    def of(cls, l: Listing) -> "ListingIn":
        return cls(price=l.price, square_feet=l.square_feet, bedrooms=l.bedrooms,
                   bathrooms=l.bathrooms, cityname=l.cityname, state=l.state,
                   amenities=None if l.amenities is None else sorted(l.amenities),
                   cats_allowed=l.cats_allowed, dogs_allowed=l.dogs_allowed)


class PreferenceIn(BaseModel):
    criterion: str
    target: float | None = None
    weight: float = Field(default=0.5, ge=0, le=1)
    place: str | None = None   # location criterion only: "City, ST" or "ST"

    def to_preference(self) -> Preference:
        try:
            return Preference(self.criterion, self.target, self.weight, self.place)
        except ValueError as e:
            raise HTTPException(422, str(e)) from e


class AssessRequest(BaseModel):
    listing: ListingIn
    preferences: list[PreferenceIn] = []


class CompareRequest(BaseModel):
    listings: list[ListingIn] = Field(min_length=1, max_length=MAX_COMPARE)
    preferences: list[PreferenceIn] = []


def _num(x) -> float | None:
    if x is None:
        return None
    x = float(x)
    return None if np.isnan(x) else x


def _pet(x) -> bool | None:
    return None if pd.isna(x) else bool(x)


# ---------------------------------------------------------------------------
# Assessment -> JSON
# ---------------------------------------------------------------------------
def assessment_json(listing: Listing, preferences: list[Preference]) -> dict:
    model = assessor()
    result = assess(listing, preferences, model)
    fit, price, prog = result.fit, result.price, result.prognosis
    drivers = price_drivers(model, listing)

    comps = price.comparables
    comparables = [{
        "id": str(r["id"]), "title": str(r["title"]), "price": float(r["price"]),
        "square_feet": float(r["square_feet"]), "bedrooms": int(r["bedrooms"]),
        "bathrooms": float(r["bathrooms"]), "cityname": str(r["cityname"]),
        "state": str(r["state"]), "latitude": _num(r.get("latitude")),
        "longitude": _num(r.get("longitude")), "distance": float(r["distance"]),
        "cats_allowed": _pet(r["cats_allowed"]), "dogs_allowed": _pet(r["dogs_allowed"]),
        "amenities": ([c for c in AMENITY_CRITERIA if r.get(c) == 1]
                      if bool(r["amenities_listed"]) else None),
    } for _, r in comps.iterrows()]

    return {
        "listing": ListingIn.of(listing).model_dump(),
        "recommendation": result.recommendation,
        "rule": result.rule,
        "reasons": result.reasons,
        "summary": plain_summary(result, listing),
        "fit": {
            "score": fit.score,
            "breakdown": [{
                "criterion": r.criterion, "label": criterion_label(r.criterion),
                "weight": r.weight, "non_negotiable": r.non_negotiable,
                "satisfaction": r.satisfaction, "normalised_weight": r.normalised_weight,
                "contribution": r.contribution,
            } for r in fit.breakdown],
            "unverifiable": fit.unverifiable,
            "vetoes": fit.vetoes,
            "limiting": [r.criterion for r in fit.limiting],
        },
        "price": {
            "asking_rent": listing.price,
            "reference_rent": price.reference_rent,
            "gap": price.gap(listing.price),
            "position": price.position,
            "n_comparables": price.n_comparables,
            "evidence_sufficient": price.evidence_sufficient,
            "level": price.level,
            "mean_distance": price.mean_distance,
            "method": price.method,
            "bands": {"in_line": config.IN_LINE_BAND, "moderate": config.MODERATE_BAND},
            "drivers": {
                "baseline_rent": drivers.baseline_rent,
                "reference_rent": drivers.reference_rent,
                "items": drivers.drivers.to_dict(orient="records"),
            },
            "comparables_summary": comparables_summary(comps, listing),
            "comparables": comparables,
        },
        "prognosis": {
            "options": [{
                "action": o.action, "label": ACTION_LABELS[o.action],
                "consequences": [{"utility": c.utility, "utility_name": UTILITY_NAMES[c.utility],
                                  "text": c.text} for c in o.consequences],
            } for o in prog.options],
            "uncertainty": prog.uncertainty,
            "scope": prog.scope,
        },
        "caveat": DATA_CAVEAT,
    }


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------
@app.get("/api/health")
def health() -> dict:
    return {"status": "ok", "listings": len(listings())}


@app.get("/api/meta")
def meta() -> dict:
    """Everything the form needs: locations, criteria, thresholds."""
    df = listings()
    counts = df.groupby(["state", "cityname"]).size().reset_index(name="n")
    states = {}
    for state, g in counts.groupby("state"):
        g = g.sort_values("n", ascending=False)
        states[state] = [{"city": c, "n": int(n)} for c, n in zip(g["cityname"], g["n"])]
    return {
        "states": states,
        "numeric_criteria": [{"criterion": c, "label": criterion_label(c)} for c in NUMERIC_CRITERIA],
        "amenities": [{"criterion": c, "label": criterion_label(c)} for c in AMENITY_CRITERIA],
        "pets": [{"criterion": c, "label": criterion_label(c)} for c in PET_CRITERIA],
        "config": {
            "budget_tolerance": config.BUDGET_TOLERANCE,
            "square_feet_tolerance": config.SQUARE_FEET_TOLERANCE,
            "bedrooms_band": config.BEDROOMS_BAND,
            "bathrooms_band": config.BATHROOMS_BAND,
            "non_negotiable_weight": config.NON_NEGOTIABLE_WEIGHT,
            "in_line_band": config.IN_LINE_BAND,
            "moderate_band": config.MODERATE_BAND,
            "fit_very_low": config.FIT_VERY_LOW,
            "fit_good": config.FIT_GOOD,
            "min_comparables": config.MIN_COMPARABLES,
        },
        "caveat": DATA_CAVEAT,
        "n_listings": len(df),
    }


@app.get("/api/use-cases")
def use_cases() -> list[dict]:
    """The use cases of the report (Chapter 8), as ready-to-send requests."""
    return [{
        "id": uc.id, "name": uc.name,
        "steps": [{
            "label": s.label,
            "listing": ListingIn.of(s.listing).model_dump(),
            "preferences": [{"criterion": p.criterion, "target": p.target, "weight": p.weight,
                             "place": p.place}
                            for p in s.preferences],
        } for s in uc.steps],
    } for uc in USE_CASES]


@app.post("/api/assess")
def assess_endpoint(req: AssessRequest) -> dict:
    return assessment_json(req.listing.to_listing(),
                           [p.to_preference() for p in req.preferences])


@app.post("/api/compare")
def compare_endpoint(req: CompareRequest) -> list[dict]:
    """Assess several listings for the same renter (same preferences)."""
    prefs = [p.to_preference() for p in req.preferences]
    return [assessment_json(l.to_listing(), prefs) for l in req.listings]


@app.get("/api/market")
def market(state: str, city: str | None = None,
           bedrooms: int | None = None) -> dict:
    """Asking-rent statistics of the 2019 data for a city (or a whole state)."""
    df = listings()
    sel = df[df["state"] == state]
    scope: Literal["city", "state"] = "state"
    if city:
        in_city = sel[sel["cityname"] == city]
        if len(in_city):
            sel, scope = in_city, "city"
    if sel.empty:
        raise HTTPException(404, f"No listings in {city or ''} {state}".strip())
    filtered = sel if bedrooms is None else sel[sel["bedrooms"] == bedrooms]

    price = filtered["price"]
    hist = {"edges": [], "counts": []}
    if len(price):
        hi = float(price.quantile(0.98))
        counts, edges = np.histogram(price.clip(upper=hi), bins=min(24, max(6, len(price) // 8)))
        hist = {"edges": [float(e) for e in edges], "counts": [int(c) for c in counts]}

    by_bed = (sel.assign(bedrooms=sel["bedrooms"].clip(upper=5))
              .groupby("bedrooms")
              .agg(n=("price", "size"), median_price=("price", "median"),
                   median_sqft=("square_feet", "median"),
                   median_ppsf=("price_per_sqft", "median"))
              .reset_index())
    amen = sel[sel["amenities_listed"].astype(bool)]
    amenity_share = sorted(
        ({"criterion": c, "label": criterion_label(c), "share": float(amen[c].mean())}
         for c in AMENITY_CRITERIA), key=lambda a: -a["share"]) if len(amen) else []
    sample = filtered.sample(min(len(filtered), 400), random_state=0)

    return {
        "scope": scope, "state": state, "city": city if scope == "city" else None,
        "n": int(len(filtered)),
        "median_price": _num(price.median()) if len(price) else None,
        "p25": _num(price.quantile(0.25)) if len(price) else None,
        "p75": _num(price.quantile(0.75)) if len(price) else None,
        "median_ppsf": _num(filtered["price_per_sqft"].median()) if len(filtered) else None,
        "pets": {"cats": _num(sel["cats_allowed"].mean()), "dogs": _num(sel["dogs_allowed"].mean())},
        "histogram": hist,
        "by_bedrooms": by_bed.to_dict(orient="records"),
        "amenity_share": amenity_share[:12],
        "scatter": [{"square_feet": float(r.square_feet), "price": float(r.price),
                     "bedrooms": int(r.bedrooms)} for r in sample.itertuples()],
        "caveat": DATA_CAVEAT,
    }


class ParseRequest(BaseModel):
    text: str = ""
    url: str | None = None


@app.post("/api/parse")
def parse_endpoint(req: ParseRequest) -> dict:
    """Fill the listing form from pasted ad text or a link (best effort)."""
    text = req.text
    if req.url:
        try:
            text = fetch_text(req.url.strip())
        except Exception as e:  # blocked, timeout, not a page...
            raise HTTPException(422, f"Could not read that link ({type(e).__name__}). "
                                     "Copy the ad text and paste it instead.") from e
    if not text.strip():
        raise HTTPException(422, "Paste the text of a listing or a link to it.")
    df = listings()
    cities = {st: sorted(g.unique()) for st, g in df.groupby("state")["cityname"]}
    return parse_listing(text, cities)
