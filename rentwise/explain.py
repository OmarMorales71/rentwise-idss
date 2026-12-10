"""Explanations for the interface (explainability layer).

Nothing here changes a decision. It only re-expresses what the models and
rules already computed, so that a non-technical renter can see *why*:

- `price_drivers`: an exact additive decomposition of the Ridge reference rent.
  Ridge is linear in log(price), so log(reference) = baseline + sum of one
  contribution per feature group (floor area, bedrooms, bathrooms, city, state).
  Each contribution is measured against the average listing of the training
  data, and exp(contribution) is the factor by which that feature moves the
  rent. The contributions add up exactly to the reference rent.
- `comparables_summary`: what the KNN comparables say in plain numbers.
- `plain_summary`: two or three sentences that state the recommendation, the
  fit and the price position in everyday language.
"""

from dataclasses import dataclass

import numpy as np
import pandas as pd

from rentwise.assess import Assessment
from rentwise.preferences import Listing, criterion_label
from rentwise.price import KNN_ATTRIBUTES, RidgeKnnPriceAssessor, _as_frame, _city_key

GROUP_LABELS = {
    "square_feet": "Floor area",
    "bedrooms": "Bedrooms",
    "bathrooms": "Bathrooms",
    "city": "City",
    "state": "State",
}

POSITION_TEXT = {
    "below": "below what similar flats ask",
    "in_line": "in line with what similar flats ask",
    "moderately_above": "moderately above what similar flats ask",
    "significantly_above": "well above what similar flats ask",
}


@dataclass
class PriceDrivers:
    baseline_rent: float        # reference rent of the "average" training listing
    reference_rent: float       # = baseline_rent * prod(factors)
    drivers: pd.DataFrame       # columns: feature, factor, effect_usd (ordered by |effect|)


def _group_of(feature_name: str) -> str:
    """Map a ColumnTransformer output name to its feature group."""
    part, _, rest = feature_name.partition("__")
    if part == "numeric":
        return rest
    return rest.split("_", 1)[0]  # "location__city_Austin, TX" -> "city"


def price_drivers(assessor: RidgeKnnPriceAssessor, listing: Listing) -> PriceDrivers:
    """Decompose the Ridge reference rent of `listing` into feature contributions."""
    pipe = assessor.reference_model
    features, ridge = pipe.named_steps["features"], pipe.named_steps["ridge"]
    groups = np.array([_group_of(n) for n in features.get_feature_names_out()])

    def contributions(frame: pd.DataFrame) -> pd.DataFrame:
        x = frame[KNN_ATTRIBUTES + ["state"]].assign(
            city=_city_key(frame["cityname"], frame["state"]))
        # Keep the one-hot matrix sparse: densifying it for all training
        # listings (rows x cities) takes several GB of memory.
        z = features.transform(x)
        return pd.DataFrame({g: np.asarray(z[:, groups == g] @ ridge.coef_[groups == g]).ravel()
                             for g in GROUP_LABELS})

    # The training mean is the same for every listing: compute it once per model.
    train_mean = getattr(assessor, "_explain_train_mean", None)
    if train_mean is None:
        train_mean = contributions(assessor.listings).mean()
        assessor._explain_train_mean = train_mean
    own = contributions(_as_frame(listing)).iloc[0]
    delta = own - train_mean

    baseline_log = float(ridge.intercept_ + train_mean.sum())
    baseline = float(np.exp(baseline_log))
    reference = float(np.exp(baseline_log + delta.sum()))

    # Dollar effects: walk from the baseline adding one factor at a time (largest
    # first) so the bars of a waterfall sum exactly to the reference rent.
    order = delta.abs().sort_values(ascending=False).index
    running, rows = baseline_log, []
    for g in order:
        before = np.exp(running)
        running += delta[g]
        rows.append({"feature": GROUP_LABELS[g], "factor": float(np.exp(delta[g])),
                     "effect_usd": float(np.exp(running) - before)})
    return PriceDrivers(baseline, reference, pd.DataFrame(rows))


def comparables_summary(comparables: pd.DataFrame, listing: Listing) -> dict:
    """Plain numbers about the KNN comparables (empty dict when there are none)."""
    if comparables.empty:
        return {}
    price = comparables["price"]
    return {
        "n": len(comparables),
        "median": float(price.median()),
        "low": float(price.min()),
        "high": float(price.max()),
        "cheaper_share": float((price < listing.price).mean()),
        "median_sqft": float(comparables["square_feet"].median()),
    }


def plain_summary(result: Assessment, listing: Listing) -> list[str]:
    """Two or three everyday-language sentences explaining the recommendation."""
    out: list[str] = []
    fit, price = result.fit, result.price

    verifiable = [r for r in fit.breakdown if r.satisfaction is not None]
    met = [r for r in verifiable if r.satisfaction >= 1.0]
    if fit.vetoes:
        out.append("It fails something you marked as non-negotiable: "
                   + ", ".join(criterion_label(c) for c in fit.vetoes) + ".")
    elif verifiable:
        s = (f"It fully meets {len(met)} of the {len(verifiable)} wishes we could check"
             f" (fit score {fit.score:.2f} out of 1).")
        if fit.limiting:
            s = s[:-1] + f"; the weakest point is {criterion_label(fit.limiting[0].criterion).lower()}."
        out.append(s)
    else:
        out.append("The ad does not state anything we can check against your wishes.")
    if fit.unverifiable:
        out.append("The ad does not say anything about "
                   + ", ".join(criterion_label(c).lower() for c in fit.unverifiable)
                   + ", so ask the landlord.")

    gap = price.gap(listing.price)
    if price.evidence_sufficient and price.position is not None and gap is not None:
        out.append(f"At ${listing.price:,.0f} the rent is {abs(gap):.0%} "
                   f"{'above' if gap >= 0 else 'below'} the RentWise estimate of "
                   f"${price.reference_rent:,.0f}, which is {POSITION_TEXT[price.position]}.")
    else:
        out.append("There are too few similar flats nearby to judge the price reliably.")
    return out
