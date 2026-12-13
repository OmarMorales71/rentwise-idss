"""Plot the satisfaction functions of the personal-fit assessment (report, Chapter 7).

Usage (from the repository root):

    uv run python scripts/plot_satisfaction.py

Writes  Documentation/figures/satisfaction_functions.pdf

The curves are computed with the functions of rentwise/fit.py and the
parameters of rentwise/config.py, so the figure shows what the system does.
"""

from __future__ import annotations

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402

from _common import FIGURES, INK, INK_2, SERIES, style_axes  # noqa: E402
from rentwise import config  # noqa: E402
from rentwise.fit import (bathrooms_satisfaction, bedrooms_satisfaction,  # noqa: E402
                          budget_satisfaction, square_feet_satisfaction)

OUT = FIGURES / "satisfaction_functions.pdf"


def main() -> None:
    panels = [
        ("Budget", "Asking rent / budget", np.linspace(0.8, 1.35, 400),
         lambda r: budget_satisfaction(r * 1000, 1000), 1.0,
         f"tolerance {config.BUDGET_TOLERANCE:.0%}"),
        ("Floor area", "Floor area / target", np.linspace(0.6, 1.2, 400),
         lambda r: square_feet_satisfaction(r * 1000, 1000), 1.0,
         f"tolerance {config.SQUARE_FEET_TOLERANCE:.0%}"),
        ("Bedrooms", "Bedrooms − target", np.linspace(-3, 1, 400),
         lambda d: bedrooms_satisfaction(3 + d, 3), 0.0, f"band {config.BEDROOMS_BAND:g}"),
        ("Bathrooms", "Bathrooms − target", np.linspace(-1.5, 1, 400),
         lambda d: bathrooms_satisfaction(2 + d, 2), 0.0, f"band {config.BATHROOMS_BAND:g}"),
    ]
    fig, axes = plt.subplots(2, 2, figsize=(6.4, 4.4))
    for ax, (title, xlabel, x, f, target, note) in zip(axes.flat, panels):
        ax.plot(x, [f(v) for v in x], color=SERIES, linewidth=2)
        style_axes(ax)
        ax.axvline(target, color=INK_2, linewidth=1, linestyle=(0, (4, 3)))
        ax.set_ylim(-0.05, 1.15)
        ax.set_yticks([0, 0.5, 1])
        ax.set_title(title, color=INK, fontsize=10, loc="left")
        ax.set_xlabel(xlabel, color=INK, fontsize=9)
        decreasing = title == "Budget"
        ax.text(0.98 if decreasing else 0.03, 0.5 if decreasing else 0.85, note,
                transform=ax.transAxes, ha="right" if decreasing else "left", va="center",
                fontsize=8.5, color=INK_2)
    for ax in axes[:, 0]:
        ax.set_ylabel("Satisfaction", color=INK, fontsize=9)
    fig.tight_layout()
    FIGURES.mkdir(parents=True, exist_ok=True)
    fig.savefig(OUT)
    print(f"Written to {OUT}")


if __name__ == "__main__":
    main()
