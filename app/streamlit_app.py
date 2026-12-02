"""RentWise Streamlit prototype.

Run from the repository root:  uv run streamlit run app/streamlit_app.py

This file only collects inputs and displays results. All decision logic lives
in the `rentwise` package and is reached through a single call to `assess()`.
"""

import sys
from pathlib import Path

# Make the `rentwise` package (in the repo root) importable when Streamlit runs this file.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import altair as alt  # noqa: E402
import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402
import streamlit as st  # noqa: E402

from rentwise import Listing, Preference, RidgeKnnPriceAssessor, assess, config  # noqa: E402
from rentwise.data import load_listings  # noqa: E402
from rentwise.examples import USE_CASES  # noqa: E402
from rentwise.explain import comparables_summary, plain_summary, price_drivers  # noqa: E402
from rentwise.prognosis import UTILITY_NAMES  # noqa: E402
from rentwise.preferences import (  # noqa: E402
    AMENITY_CRITERIA, NUMERIC_CRITERIA, PET_CRITERIA, criterion_label,
)

st.set_page_config(page_title="RentWise IDSS", layout="wide")

DATA_CAVEAT = ("Reference rents come from 2019 US asking rents (UCI Apartment for Rent "
               "Classified). They are not current market rents or agreed prices.")
PET_OPTIONS = ["Allowed", "Not allowed", "Not stated"]
OPTIONAL_CRITERIA = AMENITY_CRITERIA + PET_CRITERIA

# ---------------------------------------------------------------------------
# Example presets for the demo: one per step of the use cases of the report
# (Chapter 8), defined in rentwise/examples.py.
# ---------------------------------------------------------------------------
PET_CHOICE = {True: "Allowed", False: "Not allowed", None: "Not stated"}


def preset_from_step(step) -> dict:
    """Turn a use-case step into the widget values of a preset."""
    l, prefs = step.listing, {p.criterion: p for p in step.preferences}
    # Numeric criteria the renter does not use get weight 0 (ignored).
    defaults = dict(budget=l.price, square_feet=l.square_feet, bedrooms=l.bedrooms,
                    bathrooms=l.bathrooms)
    targets = {c: (prefs[c].target if c in prefs else defaults[c]) for c in NUMERIC_CRITERIA}
    return dict(
        price=int(l.price), sqft=int(l.square_feet), bedrooms=int(l.bedrooms),
        bathrooms=float(l.bathrooms), state=l.state, city=l.cityname,
        amen_listed=l.amenities is not None, amenities=sorted(l.amenities or []),
        cats=PET_CHOICE[l.cats_allowed], dogs=PET_CHOICE[l.dogs_allowed],
        targets={c: (float(v) if c == "bathrooms" else int(v)) for c, v in targets.items()},
        weights={c: (prefs[c].weight if c in prefs else 0.0) for c in NUMERIC_CRITERIA},
        extras={c: p.weight for c, p in prefs.items() if c not in NUMERIC_CRITERIA},
    )


PRESETS = {f"{uc.id}: {step.label}" if len(uc.steps) > 1 else f"{uc.id}: {uc.name}":
           preset_from_step(step) for uc in USE_CASES for step in uc.steps}


@st.cache_data
def get_listings() -> pd.DataFrame:
    return load_listings()


@st.cache_resource
def get_price_assessor() -> RidgeKnnPriceAssessor:
    # Fitted once on all prepared listings when the interface starts.
    return RidgeKnnPriceAssessor(get_listings())


def apply_preset(name: str) -> None:
    """Write a preset into the widgets' session state."""
    p = PRESETS[name]
    ss = st.session_state
    for key in ("price", "sqft", "bedrooms", "bathrooms", "state", "city",
                "amen_listed", "amenities", "cats", "dogs"):
        ss[key] = p[key]
    for c in NUMERIC_CRITERIA:
        ss[f"target_{c}"] = p["targets"][c]
        ss[f"weight_{c}"] = min(p["weights"][c], 0.95)
        ss[f"nn_{c}"] = p["weights"][c] == 1.0
    ss["extras"] = list(p["extras"])
    for c in OPTIONAL_CRITERIA:
        w = p["extras"].get(c, 0.5)
        ss[f"weight_{c}"] = min(w, 0.95)
        ss[f"nn_{c}"] = w == 1.0


def on_preset_change() -> None:
    apply_preset(st.session_state["preset"])


def pet_value(choice: str) -> bool | None:
    return {"Allowed": True, "Not allowed": False, "Not stated": None}[choice]


def weight_input(criterion: str, container) -> float:
    """Weight slider plus a 'Non-negotiable' checkbox that forces the weight to 1.0."""
    left, right = container.columns([3, 2])
    nn = right.checkbox("Non-negotiable", key=f"nn_{criterion}")
    w = left.slider("Weight", 0.0, 1.0, step=0.05, key=f"weight_{criterion}", disabled=nn,
                    label_visibility="collapsed")
    return 1.0 if nn else w


def _pets(value) -> str:
    return {True: "Allowed", False: "Not allowed"}.get(value, "Not stated")


def _amenities_of_row(row) -> set[str] | None:
    if not row.get("amenities_listed", False):
        return None
    return {c for c in AMENITY_CRITERIA if row.get(c, 0) == 1}


def render_comparison(listing: Listing, other: pd.Series) -> None:
    """Side-by-side view of the assessed listing and one comparable listing."""
    st.markdown("##### Side by side")
    gap = other["price"] - listing.price
    per_sqft_this = listing.price / listing.square_feet
    per_sqft_other = other["price"] / other["square_feet"]
    rows = [
        ("Asking rent", f"${listing.price:,.0f}", f"${other['price']:,.0f}",
         f"{gap:+,.0f} $"),
        ("Rent per sq ft", f"${per_sqft_this:.2f}", f"${per_sqft_other:.2f}",
         f"{per_sqft_other - per_sqft_this:+.2f} $"),
        ("Floor area", f"{listing.square_feet:,.0f} sq ft", f"{other['square_feet']:,.0f} sq ft",
         f"{other['square_feet'] - listing.square_feet:+,.0f}"),
        ("Bedrooms", f"{listing.bedrooms:.0f}", f"{other['bedrooms']:.0f}",
         f"{other['bedrooms'] - listing.bedrooms:+.0f}"),
        ("Bathrooms", f"{listing.bathrooms:g}", f"{other['bathrooms']:g}",
         f"{other['bathrooms'] - listing.bathrooms:+g}"),
        ("Location", f"{listing.cityname}, {listing.state}",
         f"{other['cityname']}, {other['state']}", ""),
        ("Cats", _pets(listing.cats_allowed), _pets(other.get("cats_allowed")), ""),
        ("Dogs", _pets(listing.dogs_allowed), _pets(other.get("dogs_allowed")), ""),
    ]
    mine, theirs = listing.amenities, _amenities_of_row(other)
    fmt = lambda a: "not listed" if a is None else (", ".join(sorted(criterion_label(c) for c in a)) or "none")
    rows.append(("Amenities", fmt(mine), fmt(theirs), ""))
    table = pd.DataFrame(rows, columns=["", "This listing", "Similar flat", "Difference"])
    st.dataframe(table, hide_index=True, width="stretch")
    if mine is not None and theirs is not None:
        only_other = theirs - mine
        only_mine = mine - theirs
        if only_other:
            st.caption("Only the similar flat has: "
                       + ", ".join(criterion_label(c) for c in sorted(only_other)))
        if only_mine:
            st.caption("Only this listing has: "
                       + ", ".join(criterion_label(c) for c in sorted(only_mine)))
    verdict = ("cheaper" if gap < 0 else "more expensive" if gap > 0 else "the same price")
    st.caption(f"\u201c{other['title']}\u201d is {verdict}"
               + ("" if gap == 0 else f" by ${abs(gap):,.0f} a month")
               + f". Similarity distance: {other['distance']:.2f} (0 = identical size, "
                 "bedrooms and bathrooms).")


# ---------------------------------------------------------------------------
# Data
# ---------------------------------------------------------------------------
try:
    listings = get_listings()
except FileNotFoundError as err:
    st.error(str(err))
    st.stop()

if "initialised" not in st.session_state:
    apply_preset(next(iter(PRESETS)))
    st.session_state["initialised"] = True

st.title("RentWise: apartment listing assessment")
st.caption(DATA_CAVEAT)

# ---------------------------------------------------------------------------
# Sidebar: the listing under assessment
# ---------------------------------------------------------------------------
with st.sidebar:
    st.selectbox("Example preset", list(PRESETS), key="preset", on_change=on_preset_change)
    st.header("The listing")
    st.number_input("Asking rent (USD / month)", min_value=100, max_value=20000, step=25,
                    key="price")
    st.number_input("Floor area (sq ft)", min_value=100, max_value=10000, step=10, key="sqft")
    st.number_input("Bedrooms", min_value=0, max_value=10, step=1, key="bedrooms")
    st.number_input("Bathrooms", min_value=0.0, max_value=10.0, step=0.5, key="bathrooms")

    states = sorted(listings["state"].unique())
    st.selectbox("State", states, key="state")
    cities = sorted(listings.loc[listings["state"] == st.session_state["state"], "cityname"].unique())
    if st.session_state.get("city") not in cities:
        st.session_state["city"] = cities[0]
    st.selectbox("City", cities, key="city")

    st.checkbox("The ad lists its amenities", key="amen_listed",
                help="Untick when the ad gives no amenity list: amenities are then unknown.")
    st.multiselect("Amenities in the ad", AMENITY_CRITERIA, format_func=criterion_label,
                   key="amenities", disabled=not st.session_state["amen_listed"])
    st.radio("Cats", PET_OPTIONS, key="cats", horizontal=True)
    st.radio("Dogs", PET_OPTIONS, key="dogs", horizontal=True)

listing = Listing(
    price=st.session_state["price"],
    square_feet=st.session_state["sqft"],
    bedrooms=st.session_state["bedrooms"],
    bathrooms=st.session_state["bathrooms"],
    cityname=st.session_state["city"],
    state=st.session_state["state"],
    amenities=set(st.session_state["amenities"]) if st.session_state["amen_listed"] else None,
    cats_allowed=pet_value(st.session_state["cats"]),
    dogs_allowed=pet_value(st.session_state["dogs"]),
)

# ---------------------------------------------------------------------------
# Preferences
# ---------------------------------------------------------------------------
with st.expander("Your preferences", expanded=True):
    st.caption("Give each criterion a target and a weight between 0 and 1 (0 = ignore). "
               "A non-negotiable criterion has weight 1.0: if the listing fails it, it is skipped.")
    preferences: list[Preference] = []
    target_labels = {"budget": "Budget (USD / month, at most)",
                     "square_feet": "Floor area (sq ft, at least)",
                     "bedrooms": "Bedrooms (at least)", "bathrooms": "Bathrooms (at least)"}
    steps = {"budget": 50, "square_feet": 25, "bedrooms": 1, "bathrooms": 0.5}
    cols = st.columns(len(NUMERIC_CRITERIA))
    for c, col in zip(NUMERIC_CRITERIA, cols):
        target = col.number_input(target_labels[c], min_value=0 * steps[c], step=steps[c],
                                  key=f"target_{c}")
        weight = weight_input(c, col)
        preferences.append(Preference(c, target, weight))

    extras = st.multiselect("Amenities and pet policy you care about", OPTIONAL_CRITERIA,
                            format_func=criterion_label, key="extras")
    extra_cols = st.columns(4)
    for i, c in enumerate(extras):
        box = extra_cols[i % 4].container(border=True)
        box.markdown(f"**{criterion_label(c)}**")
        preferences.append(Preference(c, weight=weight_input(c, box)))

# ---------------------------------------------------------------------------
# Assessment: the only call into the decision logic
# ---------------------------------------------------------------------------
result = assess(listing, preferences, get_price_assessor())

# Soft, friendly palette: light background + dark text of the same hue.
COLOURS = {"Shortlist": ("#e3f4ec", "#1f6f4a"), "Review": ("#fdf1dc", "#8a5a00"),
           "Skip": ("#fbe6e2", "#9b3a2f")}
MEANING = {"Shortlist": "Worth pursuing: contact the landlord or book a viewing.",
           "Review": "Possibly good, but check the open points before you decide.",
           "Skip": "Not recommended for you. Keep searching."}

# ---------------------------------------------------------------------------
# Verdict and plain-language explanation
# ---------------------------------------------------------------------------
bg, fg = COLOURS[result.recommendation]
st.markdown(
    f"<div style='display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:4px 0 8px'>"
    f"<span style='font-size:16px;color:#5f6b6d'>Recommendation:</span>"
    f"<span style='background:{bg};color:{fg};border:1px solid {fg}40;border-radius:999px;"
    f"padding:4px 16px;font-size:22px;font-weight:700'>{result.recommendation}</span>"
    f"<span style='color:{fg};font-size:15px'>{MEANING[result.recommendation]}</span></div>",
    unsafe_allow_html=True,
)
with st.container(border=True):
    st.markdown("**In short**")
    for sentence in plain_summary(result, listing):
        st.markdown(f"- {sentence}")

price = result.price
gap = price.gap(listing.price)
m1, m2, m3, m4 = st.columns(4)
m1.metric("Asking rent", f"${listing.price:,.0f}")
m2.metric("Our estimate", "n/a" if price.reference_rent is None else f"${price.reference_rent:,.0f}",
          delta=None if gap is None else f"{gap:+.0%} vs estimate", delta_color="inverse")
m3.metric("Personal fit", "n/a" if result.fit.score is None else f"{result.fit.score:.0%}")
m4.metric("Similar flats found", price.n_comparables)

tab_price, tab_fit, tab_options, tab_details = st.tabs(
    ["Price explained", "Personal fit", "What each option means", "Technical details"])

# ---------------------------------------------------------------------------
# Price: Ridge drivers (why this estimate) and KNN comparables (who we compare with)
# ---------------------------------------------------------------------------
with tab_price:
    if not price.evidence_sufficient:
        st.warning("Too few similar flats nearby: no price judgement is made. "
                   "The estimate below is indicative only.")
    left, right = st.columns(2)

    with left:
        st.markdown("##### Why we estimate this rent")
        drivers = price_drivers(get_price_assessor(), listing)
        st.caption(f"A typical listing in the data asks about **${drivers.baseline_rent:,.0f}**. "
                   "Each bar shows how one feature of this flat moves the estimate up or down "
                   f"(Ridge regression), ending at **${drivers.reference_rent:,.0f}**.")
        d = drivers.drivers.assign(
            direction=lambda x: np.where(x["effect_usd"] >= 0, "raises rent", "lowers rent"),
            label=lambda x: x["effect_usd"].map(lambda v: f"{v:+,.0f} $"))
        bars = alt.Chart(d).mark_bar().encode(
            x=alt.X("effect_usd:Q", title="Effect on the estimate (USD / month)"),
            y=alt.Y("feature:N", sort=None, title=None),
            color=alt.Color("direction:N", title=None,
                            scale=alt.Scale(domain=["raises rent", "lowers rent"],
                                            range=["#e07a5f", "#81b29a"])),
            tooltip=["feature", alt.Tooltip("effect_usd:Q", format="+,.0f", title="USD"),
                     alt.Tooltip("factor:Q", format=".2f", title="x factor")],
        )
        text = bars.mark_text(align="left", dx=4).encode(text="label:N", color=alt.value("gray"))
        st.altair_chart((bars + text).properties(height=230), width="stretch")

    with right:
        st.markdown("##### The most similar flats nearby")
        comp = price.comparables
        info = comparables_summary(comp, listing)
        if info:
            where = {"city": listing.cityname, "state": f"the state of {listing.state}"}.get(
                price.level, "the data")
            st.caption(
                f"The {info['n']} flats in {where} closest in size, bedrooms and bathrooms "
                f"(k-nearest neighbours) ask between **${info['low']:,.0f}** and "
                f"**${info['high']:,.0f}**, median **${info['median']:,.0f}**. "
                f"{info['cheaper_share']:.0%} of them are cheaper than this flat.")
            points = comp.assign(kind="similar flat")[["square_feet", "price", "kind", "title"]]
            this = pd.DataFrame([{"square_feet": listing.square_feet, "price": listing.price,
                                  "kind": "this flat", "title": "This listing"}])
            scatter = alt.Chart(pd.concat([points, this])).mark_circle().encode(
                x=alt.X("square_feet:Q", title="Floor area (sq ft)", scale=alt.Scale(zero=False, padding=30),
                      axis=alt.Axis(format=",.0f", tickMinStep=10)),
                y=alt.Y("price:Q", title="Asking rent (USD)", scale=alt.Scale(zero=False),
                      axis=alt.Axis(format="$,.0f")),
                color=alt.Color("kind:N", title=None,
                                scale=alt.Scale(domain=["this flat", "similar flat"],
                                                range=["#e07a5f", "#9aa9bb"])),
                size=alt.Size("kind:N", scale=alt.Scale(domain=["this flat", "similar flat"],
                                                        range=[260, 80]), legend=None),
                tooltip=["title", alt.Tooltip("square_feet:Q", format=",.0f", title="sq ft"),
                         alt.Tooltip("price:Q", format="$,.0f", title="rent")],
            )
            st.altair_chart(scatter.properties(height=230), width="stretch")
        else:
            st.info("No similar flats found in the data.")

    if info:
        st.markdown("##### Closest matches")
        st.caption("Click **Compare** on a flat to see it side by side with this listing.")
        top = comp.head(5)
        if st.session_state.get("compare_id") not in set(top["id"]):
            st.session_state["compare_id"] = None
        cards = st.columns(len(top))
        for i, (card, (_, row)) in enumerate(zip(cards, top.iterrows()), start=1):
            selected = st.session_state["compare_id"] == row["id"]
            with card.container(border=True):
                st.markdown(f"**#{i} · ${row['price']:,.0f}**")
                st.caption(f"{row['square_feet']:,.0f} sq ft · {row['bedrooms']:.0f} bd · "
                           f"{row['bathrooms']:g} ba  \n{row['cityname']}")
                if st.button("Hide" if selected else "Compare", key=f"cmp_{row['id']}",
                             type="primary" if selected else "secondary", width="stretch"):
                    st.session_state["compare_id"] = None if selected else row["id"]
                    st.rerun()

        if st.session_state["compare_id"] is not None:
            other = top[top["id"] == st.session_state["compare_id"]].iloc[0]
            render_comparison(listing, other)

# ---------------------------------------------------------------------------
# Personal fit
# ---------------------------------------------------------------------------
with tab_fit:
    rows = [{
        "criterion": criterion_label(r.criterion),
        "weight": r.weight,
        "non-negotiable": r.non_negotiable,
        "satisfaction": r.satisfaction,
        "contribution": round(r.contribution, 3),
    } for r in result.fit.breakdown]
    if rows:
        breakdown = pd.DataFrame(rows)
        st.caption("How well the flat meets each wish (1 = fully). Wishes with a higher weight "
                   "count more in the fit score.")
        st.bar_chart(breakdown.dropna(subset=["satisfaction"]).set_index("criterion")["satisfaction"],
                     horizontal=True, y_label="", x_label="satisfaction (0 to 1)")
    if result.fit.unverifiable:
        st.warning("Not stated in the listing, left out of the score: "
                   + ", ".join(criterion_label(c) for c in result.fit.unverifiable))

# ---------------------------------------------------------------------------
# Prognosis
# ---------------------------------------------------------------------------
with tab_options:
    st.caption("Expected consequences for financial protection (U1), opportunity preservation (U2) "
               "and search effort (U3). The decision remains yours.")
    cols = st.columns(len(result.prognosis.options))
    for col, option in zip(cols, result.prognosis.options):
        with col.container(border=True):
            st.markdown(f"**{option.label}**")
            for c in option.consequences:
                st.markdown(f"- *{UTILITY_NAMES[c.utility].capitalize()} ({c.utility})*: {c.text}")
    st.markdown("**Uncertainty behind this assessment**")
    for note in result.prognosis.uncertainty:
        st.markdown(f"- {note}")
    st.caption(result.prognosis.scope)

# ---------------------------------------------------------------------------
# Technical details: everything the decision is based on
# ---------------------------------------------------------------------------
with tab_details:
    st.markdown(f"**Rule applied:** {result.rule}")
    for reason in result.reasons:
        st.markdown(f"- {reason}")
    st.markdown("**Price model**")
    st.caption(price.method)
    a, b, c = st.columns(3)
    a.metric("Evidence level", price.level)
    b.metric("Mean distance of comparables",
             "n/a" if price.mean_distance is None else f"{price.mean_distance:.2f}",
             help=f"Evidence is sufficient when {config.KNN_K} comparables are found and their "
                  f"mean standardised distance is at most {config.MAX_MEAN_DISTANCE}.")
    c.metric("Evidence sufficient", "yes" if price.evidence_sufficient else "no")
    st.markdown("**Ridge drivers** (multiplicative factor on the estimate vs a typical listing)")
    st.dataframe(drivers.drivers.round(3), hide_index=True, width="stretch")
    if rows:
        st.markdown("**Fit breakdown** (weighted sum model)")
        st.dataframe(breakdown, hide_index=True, width="stretch")
    if price.n_comparables:
        st.markdown("**Comparable listings** (closest first)")
        show = ["title", "price", "square_feet", "bedrooms", "bathrooms", "cityname", "state",
                "listed_at", "distance"]
        st.dataframe(comp[[c for c in show if c in comp]], hide_index=True, width="stretch")
        st.caption("The estimate comes from a Ridge model fitted on all prepared listings, "
                   "so it need not equal the median of these comparables.")

st.info(DATA_CAVEAT)
