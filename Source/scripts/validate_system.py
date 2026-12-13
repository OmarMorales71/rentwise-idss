"""Complementary validation of the IDSS, by component and as a whole.

Usage (from the repository root, after scripts/evaluate_test.py):

    uv run python scripts/validate_system.py

Writes  Models/results/system_validation.md

No parameter is chosen here: every check uses the values of rentwise/config.py.
It adds to Models/results/test_evaluation.md the evidence that a single test score
cannot give:

1. Uncertainty of the accuracy figures: bootstrap 95% intervals of the error
   of the reference on the test set, and of the difference with the baselines.
2. Bias of the reference by rent level: whether cheap or expensive listings
   are systematically judged too cheap or too expensive.
3. A second out-of-time check: models fitted on December 2018 listings,
   assessed on February 2019 listings.
4. Detection of overpricing: test listings whose asking rent is raised by a
   known percentage, and the share of them that the price assessment flags.
5. Joint perturbation of the knowledge-based parameters (all six at once),
   which the one-at-a-time analysis of calibrate_parameters.py cannot show.
6. Response time of the complete system.

The rule base itself (completeness, consistency, safety) and the monotonicity
and robustness properties are verified by the tests in tests/test_rule_base.py
and tests/test_properties.py.
"""

from __future__ import annotations

import time

import numpy as np
import pandas as pd

from _common import RESULTS, load_periods, md_table, metrics, write
from _renters import simulate
from calibrate_parameters import (GRIDS, N_RENTERS, REVIEW_MAX, classify, price_assessments)
from compare_price_models import knn_predict, naive_predict
from rentwise import config
from rentwise.assess import assess
from rentwise.data import load_listings
from rentwise.preferences import Listing
from rentwise.price import RidgeKnnPriceAssessor

OUT = RESULTS / "system_validation.md"
N_BOOT = 1000
N_DRAWS = 100
MARKUPS = (0.0, 0.10, 0.20, 0.30, 0.40, 0.50, 0.75, 1.00)
RANK = {"Skip": 0, "Review": 1, "Shortlist": 2}


def bootstrap(y: np.ndarray, preds: dict[str, np.ndarray], rng) -> dict[str, np.ndarray]:
    """Bootstrap distribution of the MAPE of each prediction (same resamples)."""
    ape = {name: np.abs(p - y) / y for name, p in preds.items()}
    idx = rng.integers(0, len(y), size=(N_BOOT, len(y)))
    return {name: e[idx].mean(axis=1) for name, e in ape.items()}


def ci(values: np.ndarray) -> str:
    lo, hi = np.percentile(values, [2.5, 97.5])
    return f"[{lo:.1%}, {hi:.1%}]"


def main() -> None:
    rng = np.random.default_rng(0)
    d = load_periods()
    train, test = d["train"], d["test"]
    assessor = RidgeKnnPriceAssessor(train)
    a1 = assessor.assess_frame(test)
    y, ref = test.price.to_numpy(float), a1.reference.to_numpy()
    suff = a1.evidence_sufficient.to_numpy()

    # --- 1. Bootstrap intervals ------------------------------------------------
    naive = naive_predict(train, test)
    knn, _ = knn_predict(train, test, config.KNN_K)
    has_knn = ~np.isnan(knn)
    boot = bootstrap(y[has_knn], {"Ridge (system)": ref[has_knn], "Naive": naive[has_knn],
                                  "KNN median": knn[has_knn]}, rng)
    boot_rows = {name: {"MAPE": float(v.mean()), "95% interval": ci(v)} for name, v in boot.items()}
    diff_rows = {
        f"{other} - Ridge": {"MAPE difference": float((boot[other] - boot["Ridge (system)"]).mean()),
                             "95% interval": ci(boot[other] - boot["Ridge (system)"])}
        for other in ("Naive", "KNN median")}

    # --- 2. Bias by rent level -------------------------------------------------
    # By quintile of the reference (calibration: conditioning on what the model
    # sees, the median gap should be about constant) and by quintile of the
    # asking rent (who gets flagged; grouping on the outcome shows some
    # regression to the mean even for a well-calibrated reference).
    gap = a1.gap.to_numpy()

    def by_quintile(values: pd.Series) -> list[tuple[str, dict]]:
        quintile = pd.qcut(values, 5, labels=[f"Q{i}" for i in range(1, 6)])
        rows = []
        for q in quintile.cat.categories:
            m = (quintile == q).to_numpy()
            pos = a1.position[m & suff]
            rows.append((f"{q} (${values[m].min():,.0f}-{values[m].max():,.0f})", {
                "Listings": int(m.sum()), "Median signed gap": float(np.median(gap[m])),
                "MAPE": float(metrics(y[m], ref[m])["MAPE"]),
                "Below": float((pos == "below").mean()),
                "Significantly above": float((pos == "significantly_above").mean())}))
        return rows

    bias_by_reference = by_quintile(pd.Series(ref, index=test.index))
    bias_by_asking = by_quintile(test.price)

    # --- 3. Second out-of-time check: Dec 2018 -> Feb 2019 ---------------------
    full = load_listings()
    full = full.assign(city=full.cityname + ", " + full.state)
    month = full.listed_at.dt.strftime("%Y-%m")
    early, feb = full[month <= "2019-01"].reset_index(drop=True), full[month == "2019-02"].reset_index(drop=True)
    early_a1 = RidgeKnnPriceAssessor(early).assess_frame(feb)
    fy, fsuff = feb.price.to_numpy(float), early_a1.evidence_sufficient.to_numpy()
    fpos = early_a1.position[fsuff]
    backtest = [
        ("Dec 2018 -> Feb 2019", {
            "n fitted": len(early), "n assessed": len(feb),
            **{k: v for k, v in metrics(fy, early_a1.reference.to_numpy()).items() if k in ("MAPE", "MdAPE")},
            "Naive MAPE": float(np.nanmean(np.abs(naive_predict(early, feb) - fy) / fy)),
            "Sufficient evidence": float(fsuff.mean()),
            "In line": float((fpos == "in_line").mean()),
            "Significantly above": float((fpos == "significantly_above").mean())}),
        ("Before Dec 2019 -> Dec 2019 (test)", {
            "n fitted": len(train), "n assessed": len(test),
            **{k: v for k, v in metrics(y, ref).items() if k in ("MAPE", "MdAPE")},
            "Naive MAPE": float(metrics(y, naive)["MAPE"]),
            "Sufficient evidence": float(suff.mean()),
            "In line": float((a1.position[suff] == "in_line").mean()),
            "Significantly above": float((a1.position[suff] == "significantly_above").mean())}),
    ]

    # --- 4. Detection of overpricing -------------------------------------------
    # KNN and Ridge do not use the asking rent, so raising it by m only moves the
    # gap: g' = (1 + g)(1 + m) - 1. Evidence and reference are unchanged.
    g = gap[suff]
    detect_rows = []
    for m in MARKUPS:
        g2 = (1 + g) * (1 + m) - 1
        detect_rows.append((f"+{m:.0%}", {
            "Flagged (moderately or significantly above)": float(np.mean(g2 > config.IN_LINE_BAND)),
            "Significantly above (Skip by R2)": float(np.mean(g2 > config.MODERATE_BAND))}))
    # Same question restricted to listings that start in line with the reference.
    inline = np.abs(g) <= config.IN_LINE_BAND
    detect_inline = []
    for m in MARKUPS[1:]:
        g2 = (1 + g[inline]) * (1 + m) - 1
        detect_inline.append((f"+{m:.0%}", {
            "Flagged (moderately or significantly above)": float(np.mean(g2 > config.IN_LINE_BAND)),
            "Significantly above (Skip by R2)": float(np.mean(g2 > config.MODERATE_BAND))}))

    # --- 5. Joint perturbation of the knowledge-based parameters ---------------
    val, fit = d["validation"], d["fit"]
    sample = val.sample(N_RENTERS, random_state=0)
    pairs = simulate(sample, reference=fit)
    saved = {n: getattr(config, n) for n in GRIDS}
    prices = price_assessments(RidgeKnnPriceAssessor(fit).assess_frame(sample))
    base, _ = classify(pairs, prices)
    draw_rng = np.random.default_rng(1)

    def joint(adjacent: bool) -> dict:
        reviews, changed = [], []
        for _ in range(N_DRAWS):
            for n, grid in GRIDS.items():
                i0 = grid.index(saved[n])
                options = grid[max(0, i0 - 1):i0 + 2] if adjacent else grid
                setattr(config, n, float(draw_rng.choice(options)))
            classes, _ = classify(pairs, prices)
            reviews.append(float(np.mean(classes == "Review")))
            changed.append(float(np.mean(classes != base)))
        for n, v in saved.items():
            setattr(config, n, v)
        reviews, changed = np.array(reviews), np.array(changed)
        return {"Review, median": float(np.median(reviews)),
                "Review, min": float(reviews.min()), "Review, max": float(reviews.max()),
                f"Draws with Review <= {REVIEW_MAX:.0%}": float(np.mean(reviews <= REVIEW_MAX)),
                "Class changed, median": float(np.median(changed)),
                "Class changed, P95": float(np.percentile(changed, 95)),
                "Class changed, max": float(changed.max())}

    joint_rows = [("Each parameter at most one grid step away", joint(adjacent=True)),
                  ("Each parameter anywhere in its grid", joint(adjacent=False))]

    # --- 6. Response time -------------------------------------------------------
    t0 = time.perf_counter()
    listings = load_listings()
    t1 = time.perf_counter()
    system = RidgeKnnPriceAssessor(listings)
    t2 = time.perf_counter()
    timing_pairs = simulate(test.sample(200, random_state=0), reference=train)
    latencies = []
    for listing, prefs in timing_pairs:
        s = time.perf_counter()
        assess(listing, prefs, system)
        latencies.append(time.perf_counter() - s)
    latencies = np.array(latencies) * 1000
    s = time.perf_counter()
    system.assess_frame(test)
    batch = time.perf_counter() - s

    out = [
        "# Complementary validation of the IDSS",
        "",
        "Generated by `scripts/validate_system.py`. Do not edit by hand.",
        "Parameters as in `rentwise/config.py`; nothing is chosen here.",
        "",
        "## 1. Uncertainty of the reference accuracy (test set, bootstrap)",
        "",
        f"{N_BOOT:,} bootstrap resamples of the {int(has_knn.sum()):,} test listings for which every model "
        "gives a reference. The same resamples are used for every model, so the differences are paired.",
        "",
        md_table(boot_rows, first="Model"),
        "",
        md_table(diff_rows, first="Comparison"),
        "",
        "An interval that does not contain 0 means that Ridge is more accurate than the baseline "
        "beyond what the choice of test listings explains.",
        "",
        "## 2. Bias of the reference by rent level (test set)",
        "",
        "Positions over the listings with sufficient evidence. Grouped by the reference, a "
        "well-calibrated model has about the same median gap in every group (here about the "
        "temporal drift of section 4 of test_evaluation.md).",
        "",
        md_table(bias_by_reference, first="Reference rent"),
        "",
        "Grouped by the asking rent, which shows which listings the price assessment flags:",
        "",
        md_table(bias_by_asking, first="Asking rent"),
        "",
        "## 3. Second out-of-time check",
        "",
        "The same system fitted on the December 2018 batch and applied to the February 2019 batch, "
        "next to the test evaluation. The parameters were calibrated on September-November 2019.",
        "",
        md_table(backtest, first="Periods"),
        "",
        "## 4. Detection of overpricing (test listings with sufficient evidence)",
        "",
        "The asking rent of every test listing is raised by a known markup, everything else unchanged. "
        "The table gives the share of listings that the price assessment then flags. The +0% row is "
        "the share flagged at the real asking rent.",
        "",
        md_table(detect_rows, first="Markup"),
        "",
        f"Restricted to the {int(inline.sum()):,} listings that are in line with their reference at "
        "the real asking rent:",
        "",
        md_table(detect_inline, first="Markup"),
        "",
        "## 5. Joint perturbation of the knowledge-based parameters (validation period)",
        "",
        f"{N_DRAWS} random draws in which all six parameters take a value from their calibration grid "
        f"at once, on the {N_RENTERS:,} simulated assessments of `calibrate_parameters.py`.",
        "",
        md_table(joint_rows, first="Draws"),
        "",
        "The first row is comparable with the stability condition of the calibration (at most 10% "
        "of the assessments change class for a move to an adjacent value), now with all parameters "
        "moving together.",
        "",
        "## 6. Response time",
        "",
        "| Step | Time |",
        "|---|---|",
        f"| Load the {len(listings):,} prepared listings | {t1 - t0:.2f} s |",
        f"| Fit Ridge and the KNN standardisation | {t2 - t1:.2f} s |",
        f"| Assess one listing for one renter (A1, A2, A3, prognosis), median of 200 | "
        f"{np.median(latencies):.1f} ms |",
        f"| Same, 95th percentile | {np.percentile(latencies, 95):.1f} ms |",
        f"| Price assessment of the {len(test):,} test listings in one batch | {batch:.2f} s |",
        "",
        "Measured on the machine that ran the script; times vary with the hardware.",
    ]
    write(OUT, out)


if __name__ == "__main__":
    main()
