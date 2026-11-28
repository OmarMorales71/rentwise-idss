"""Calibrate the parameters of the IDSS on the validation period.

Usage (from the repository root, after scripts/clean_dataset.py):

    uv run python scripts/calibrate_parameters.py

Writes  results/calibration.md
        report/figures/gap_bands.pdf, report/figures/distance_error.pdf

Every choice is made on the validation period (September-November 2019), with
the price models fitted on the fitting set (before September 2019). The test
set is not read. The criteria are explained in report/validation_criteria.md:

1. d_max  = 95th percentile of the mean distance of the comparables.
2. b1, b2 = 50th and 90th percentiles of the absolute gap |asking - reference| / reference,
            over the validation listings with sufficient evidence.
3. Knowledge-based parameters: one-at-a-time sensitivity analysis on simulated
   renters. A value is kept when Review stays at most REVIEW_MAX of the
   assessments and moving to an adjacent grid value changes the class of at
   most FLIP_MAX of them.

The selected values must then be copied into rentwise/config.py.
"""

from __future__ import annotations

import math

import numpy as np
import pandas as pd

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

from _common import RESULTS, ROOT, VALIDATION_FROM, load_periods, md_table, write
from _renters import simulate
from rentwise import config
from rentwise.fit import personal_fit
from rentwise.price import PriceAssessment, RidgeKnnPriceAssessor
from rentwise.rules import recommend

OUT = RESULTS / "calibration.md"
D_MAX_PERCENTILE = 95
BAND_PERCENTILES = (50, 90)
REVIEW_MAX = 0.50
FLIP_MAX = 0.10
N_RENTERS = 10_000
INITIAL_BANDS = (0.10, 0.25)  # price bands set by the team before calibration

GRIDS = {
    "BUDGET_TOLERANCE": [0.10, 0.15, 0.20, 0.25, 0.30],
    "SQUARE_FEET_TOLERANCE": [0.15, 0.20, 0.25, 0.30, 0.35],
    "BEDROOMS_BAND": [1.0, 1.5, 2.0, 2.5, 3.0],
    "BATHROOMS_BAND": [0.5, 0.75, 1.0, 1.25, 1.5],
    "FIT_VERY_LOW": [0.30, 0.35, 0.40, 0.45, 0.50],
    "FIT_GOOD": [0.60, 0.65, 0.70, 0.75, 0.80],
}


def ceil2(x: float) -> float:
    return math.ceil(x * 100) / 100


def round2(x: float) -> float:
    return round(x, 2)


def price_assessments(a1: pd.DataFrame) -> list[PriceAssessment]:
    """Turn the rows of assess_frame into the PriceAssessment used by the rules."""
    return [PriceAssessment(r.reference, r.position, int(r.n_comparables),
                            bool(r.evidence_sufficient),
                            mean_distance=None if np.isnan(r.mean_distance) else r.mean_distance)
            for r in a1.itertuples()]


def classify(pairs, prices) -> tuple[np.ndarray, np.ndarray]:
    classes, rules = [], []
    for (listing, prefs), price in zip(pairs, prices):
        rec, rule, _ = recommend(personal_fit(listing, prefs), price, listing.price)
        classes.append(rec)
        rules.append(rule)
    return np.array(classes), np.array(rules)


def shares(classes: np.ndarray, rules: np.ndarray) -> dict:
    row = {c: float(np.mean(classes == c)) for c in ("Shortlist", "Review", "Skip")}
    row.update({r: float(np.mean(rules == r)) for r in ("R1", "R2", "R3", "R4")})
    return row


FIGURES = ROOT / "report" / "figures"
SERIES = "#257de0"      # single data series
INK = "#191919"         # primary text
INK_2 = "#666666"       # secondary text, reference lines
GRID = "#e6e6e6"


def _style(ax) -> None:
    ax.spines[["top", "right"]].set_visible(False)
    ax.spines[["left", "bottom"]].set_color(INK_2)
    ax.tick_params(colors=INK_2, labelcolor=INK, labelsize=9)
    ax.grid(axis="y", color=GRID, linewidth=0.8)
    ax.set_axisbelow(True)


def plot_gap_bands(gap: np.ndarray, b1: float, b2: float) -> None:
    """Histogram of the signed gap with the calibrated price bands."""
    lo, hi = -0.6, 1.2
    shown = gap[(gap >= lo) & (gap <= hi)]
    fig, ax = plt.subplots(figsize=(6.4, 3.3))
    counts, _, _ = ax.hist(shown * 100, bins=np.arange(lo * 100, hi * 100 + 2.5, 2.5),
                           color=SERIES, edgecolor="white", linewidth=0.6)
    _style(ax)
    top = counts.max() * 1.42
    ax.set_ylim(0, top)
    for x in (-b1, b1, b2):
        ax.axvline(x * 100, color=INK_2, linewidth=1.2, linestyle=(0, (4, 3)))
    for x, text in (((lo - b1) * 50, "below"), (0, "in line"),
                    ((b1 + b2) * 50, "moderately\nabove"), ((b2 + hi) * 50, "significantly\nabove")):
        ax.text(x, top * 0.97, text, ha="center", va="top", fontsize=9, color=INK)
    for x, text in ((-b1, f"−{b1:.0%}"), (b1, f"+{b1:.0%}"), (b2, f"+{b2:.0%}")):
        ax.text(x * 100 + 1.2, top * 0.76, text, ha="left", va="top", fontsize=8.5, color=INK_2)
    ax.set_xlim(lo * 100, hi * 100)
    ax.set_xlabel("Gap between asking rent and reference (%)", color=INK, fontsize=9.5)
    ax.set_ylabel("Listings", color=INK, fontsize=9.5)
    fig.tight_layout()
    fig.savefig(FIGURES / "gap_bands.pdf")
    plt.close(fig)
    print(f"gap_bands.pdf: {1 - len(shown) / len(gap):.1%} of gaps outside the plotted range")


def plot_distance_error(mapes: list[float]) -> None:
    """Ridge MAPE by decile of the mean distance of the comparables."""
    fig, ax = plt.subplots(figsize=(6.4, 2.9))
    x = np.arange(1, len(mapes) + 1)
    ax.bar(x, np.array(mapes) * 100, width=0.72, color=SERIES, edgecolor="white", linewidth=1.2)
    _style(ax)
    for i in (int(np.argmin(mapes)), int(np.argmax(mapes)), len(mapes) - 1):
        ax.text(x[i], mapes[i] * 100 + 0.4, f"{mapes[i]:.1%}", ha="center", va="bottom",
                fontsize=8.5, color=INK)
    ax.set_xticks(x, [str(i) for i in x])
    ax.set_ylim(0, max(mapes) * 100 * 1.15)
    ax.set_xlabel("Decile of the mean distance of the comparables (1 = closest)", color=INK, fontsize=9.5)
    ax.set_ylabel("Ridge MAPE (%)", color=INK, fontsize=9.5)
    fig.tight_layout()
    fig.savefig(FIGURES / "distance_error.pdf")
    plt.close(fig)


def main() -> None:
    d = load_periods()
    fit, val = d["fit"], d["validation"]
    assessor = RidgeKnnPriceAssessor(fit, max_mean_distance=np.inf)
    raw = assessor.assess_frame(val)
    ape = np.abs(val.price.to_numpy() - raw.reference.to_numpy()) / val.price.to_numpy()

    # --- 1. d_max -------------------------------------------------------------
    full = raw.n_comparables >= config.KNN_K
    d_max = ceil2(np.percentile(raw.mean_distance[full], D_MAX_PERCENTILE))
    deciles = pd.qcut(raw.mean_distance[full], 10, duplicates="drop")
    by_decile = [(str(interval), {"Listings": int(m.sum()), "Ridge MAPE": float(ape[full][m].mean())})
                 for interval, m in ((iv, (deciles == iv).to_numpy()) for iv in deciles.cat.categories)]

    # --- 2. price bands -------------------------------------------------------
    sufficient = full & (raw.mean_distance <= d_max)
    gap = raw.gap[sufficient].to_numpy()
    b1, b2 = (round2(np.percentile(np.abs(gap), p)) for p in BAND_PERCENTILES)
    gap_pct = {f"P{p}": float(np.percentile(np.abs(gap), p)) for p in (25, 50, 75, 90, 95)}

    def positions(in_line: float, moderate: float) -> dict:
        return {"Below": float(np.mean(gap < -in_line)),
                "In line": float(np.mean(np.abs(gap) <= in_line)),
                "Moderately above": float(np.mean((gap > in_line) & (gap <= moderate))),
                "Significantly above": float(np.mean(gap > moderate))}

    band_rows = [(f"Initial (±{INITIAL_BANDS[0]:.0%}, +{INITIAL_BANDS[1]:.0%})",
                  positions(*INITIAL_BANDS)),
                 (f"Calibrated (±{b1:.0%}, +{b2:.0%})", positions(b1, b2))]

    # Apply the calibrated price parameters before studying the knowledge base.
    config.MAX_MEAN_DISTANCE, config.IN_LINE_BAND, config.MODERATE_BAND = d_max, b1, b2

    # --- 3. knowledge-based parameters ----------------------------------------
    sample = val.sample(N_RENTERS, random_state=0)
    pairs = simulate(sample, reference=fit)
    a1 = RidgeKnnPriceAssessor(fit).assess_frame(sample)
    prices = price_assessments(a1)
    base_classes, base_rules = classify(pairs, prices)
    baseline = shares(base_classes, base_rules)

    sensitivity, decisions = {}, []
    for name, grid in GRIDS.items():
        initial = getattr(config, name)
        rows, results = [], {}
        for value in grid:
            setattr(config, name, value)
            classes, rules = classify(pairs, prices)
            results[value] = classes
            rows.append((f"{value:g}" + (" (initial)" if value == initial else ""),
                         {**shares(classes, rules),
                          "Changed class": float(np.mean(classes != base_classes))}))
        setattr(config, name, initial)

        def ok(i: int) -> bool:
            review = float(np.mean(results[grid[i]] == "Review"))
            flips = [float(np.mean(results[grid[i]] != results[grid[j]]))
                     for j in (i - 1, i + 1) if 0 <= j < len(grid)]
            return review <= REVIEW_MAX and max(flips) <= FLIP_MAX

        i0 = grid.index(initial)
        candidates = sorted(range(len(grid)), key=lambda i: (abs(i - i0), i))
        chosen = next((grid[i] for i in candidates if ok(i)), None)
        decisions.append((name, {"Initial": f"{initial:g}",
                                 "Initial meets criteria": "yes" if ok(i0) else "no",
                                 "Selected": "keep initial (no value meets the criteria)"
                                 if chosen is None else f"{chosen:g}"}))
        sensitivity[name] = rows

    out = [
        "# Calibration of the IDSS parameters (validation period)",
        "",
        "Generated by `scripts/calibrate_parameters.py`. Do not edit by hand.",
        "Criteria: `report/validation_criteria.md`. Copy the selected values into `rentwise/config.py`.",
        "",
        f"- Fitting set: {len(fit):,} listings posted before {VALIDATION_FROM}",
        f"- Validation period: {len(val):,} listings (September-November 2019); the test set is not read",
        f"- Price models: Ridge alpha = {config.RIDGE_ALPHA:g}, KNN k = {config.KNN_K}",
        "",
        "## 1. Maximum mean distance of the comparables (d_max)",
        "",
        f"Validation listings with {config.KNN_K} comparables: {full.mean():.1%} "
        f"(city level {np.mean(raw.level[full] == 'city'):.1%}, state level {np.mean(raw.level[full] == 'state'):.1%}).",
        "",
        f"**d_max = P{D_MAX_PERCENTILE} of the mean distance = {d_max:.2f}** "
        f"(rounded up to two decimals). Listings above it: {np.mean(raw.mean_distance[full] > d_max):.1%}.",
        "",
        "Ridge error by decile of the mean distance:",
        "",
        md_table(by_decile, first="Mean distance"),
        "",
        "## 2. Price bands (b1, b2)",
        "",
        f"Gap = (asking - reference) / reference, over the {int(sufficient.sum()):,} validation "
        "listings with sufficient evidence.",
        "",
        md_table({"Absolute gap": gap_pct}, first="Percentile"),
        "",
        f"- Median signed gap: {np.median(gap):+.1%}",
        f"- **b1 = P{BAND_PERCENTILES[0]} = {b1:.2f}** (in line: -b1 <= gap <= b1)",
        f"- **b2 = P{BAND_PERCENTILES[1]} = {b2:.2f}** (significantly above: gap > b2)",
        "",
        "Price positions of the validation listings with sufficient evidence:",
        "",
        md_table(band_rows, first="Bands"),
        "",
        "## 3. Knowledge-based parameters (sensitivity analysis)",
        "",
        f"- {N_RENTERS:,} validation listings, one simulated renter each (`scripts/_renters.py`, seed fixed)",
        f"- Price parameters as calibrated above (d_max = {d_max:.2f}, b1 = {b1:.2f}, b2 = {b2:.2f})",
        f"- Criteria: Review at most {REVIEW_MAX:.0%} of the assessments, and at most {FLIP_MAX:.0%} "
        "of the assessments change class when the parameter moves to an adjacent grid value",
        "- One parameter varies at a time; the others keep their initial values",
        "",
        "### Baseline (all initial values)",
        "",
        md_table({"Baseline": baseline}, first="Values"),
        "",
        "### Selected values",
        "",
        md_table(decisions, first="Parameter"),
        "",
    ]
    for name, rows in sensitivity.items():
        out += [f"### {name}", "", md_table(rows, first="Value"), ""]
    write(OUT, out)
    plot_gap_bands(gap, b1, b2)
    plot_distance_error([row["Ridge MAPE"] for _, row in by_decile])


if __name__ == "__main__":
    main()
