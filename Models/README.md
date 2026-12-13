# Models

This folder contains readable model artifacts used by the prototype.

- `price.py` — Ridge reference-rent and KNN comparable-rent assessment;
- `fit.py`, `rules.py`, `assess.py` — weighted fit and recommendation logic;
- `config.py` — validated thresholds and model parameters;
- `results/` — evaluation and calibration reports;
- `figures/` — model-related plots.

The models are fitted at runtime from the prepared dataset, so no opaque binary
model file is required. The canonical implementation remains in `rentwise/`.
