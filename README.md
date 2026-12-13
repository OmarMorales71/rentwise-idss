# RentWise IDSS

An Intelligent Decision Support System (IDSS) that helps users assess whether an apartment listing offers reasonable value and matches their personal preferences.

The user provides an apartment listing they have found and their preferences. Each preference (budget, size, bedrooms, bathrooms, amenities, pet policy) has a target value and an importance weight between 0 and 1; a weight of 1.0 marks it as non-negotiable. The system evaluates the asking rent against comparable listings, measures how well the listing satisfies the weighted preferences, and produces an explainable recommendation:

- **Shortlist** — no non-negotiable preference fails, the weighted personal fit is good and the apartment appears to offer reasonable value.
- **Review** — more information or comparable listings are needed (for example, a non-negotiable preference cannot be verified from the listing), or the price or fit assessment is intermediate.
- **Skip** — the apartment fails a non-negotiable preference, has a very low personal fit, or appears to offer poor value when sufficient comparison data is available.

## Setup (uv)
*I (lars) preferably use uv. The same setup can be done using other tools like pip or conda*

1. Install [uv](https://docs.astral.sh/uv/getting-started/installation/) (e.g. `brew install uv`).
2. Change into `Source/` and run `uv sync`. This creates `.venv/` with all dependencies from `Source/pyproject.toml` / `Source/uv.lock`.
3. Run code from `Source/`, or select the Source environment as the VS Code interpreter.
4. Add a package with `uv add <package>` from `Source/` (commit `Source/pyproject.toml` and `Source/uv.lock`).

## Dataset

The project uses the **Apartment for Rent Classified** dataset from the UCI Machine Learning Repository:

- Dataset page: https://archive.ics.uci.edu/dataset/555/apartment
- Dataset ID: 555
- Geographic scope: United States
- Data period: historical rental listings from 2019

The dataset includes listing attributes such as rent, square footage, bedrooms, bathrooms, location and amenities. The files are in `Data/raw/` and `Data/processed/`; the cleaning steps and summary are in [`Data/README_dataset.md`](Data/README_dataset.md).

**Important limitation:** The dataset contains historical asking rents, not current market rents or confirmed final rental prices. Any estimate produced by this project should be interpreted in the context of the dataset's coverage and time period.

## Repository structure

```text
rentwise-idss/
├── Documentation/       final report source/PDF, figures, validation criteria
├── Data/                 raw and processed CSV files and cleaning report
├── Models/               model code, generated results, and figures
├── Source/               canonical Python/API/web source, scripts, tests
│   ├── rentwise/
│   ├── scripts/
│   ├── app/ and api/
│   ├── web/
│   ├── tests/
│   └── pyproject.toml / uv.lock / requirements.txt
├── Demo/                 3–5 minute demonstration video and README
├── Presentation/         public presentation PDF and README
├── README.md
└── README.txt
```

Keep `Data/raw/` unchanged: do not clean, transform, rename or overwrite the original data. To rebuild the clean data, run `uv run python scripts/clean_dataset.py` from `Source/`.

## Required final-delivery structure

The course submission folders are maintained at the repository root:

```text
Documentation/   final report source/PDF, figures, and time sheets
Data/            raw archive/source CSV, processed CSV, and cleaning report
Models/          model and decision-rule code, results, and figures
Source/          submission copy of the runnable source code and tests
Demo/            3–5 minute demonstration video
Presentation/    public presentation, maximum 15 slides
README.txt       plain-text delivery overview
README.md        this GitHub project guide
```

`Source/` is now the canonical code directory, `Documentation/` is the
canonical report directory, `Data/` is the canonical data directory, and
`Models/` contains the model outputs.

## Running the prototype

```bash
cd Source
uv sync                                          # install dependencies
uv run python scripts/clean_dataset.py           # only if Data/processed/apartments_clean.csv is missing
uv run streamlit run app/streamlit_app.py        # start the user interface
uv run pytest                                    # run the tests
```

The app opens at http://localhost:8501. Pick an example preset in the sidebar, one per step of the use cases of the report (UC1–UC5), or enter your own listing and preferences.

### Web app (recommended)

**1. Install the two tools** (once):

```bash
# macOS / Linux
curl -LsSf https://astral.sh/uv/install.sh | sh
curl -fsSL https://bun.sh/install | bash
```

```powershell
# Windows (PowerShell)
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
powershell -c "irm bun.sh/install.ps1 | iex"
```

Open a new terminal afterwards so `uv` and `bun` are found.

**2. Start the app** from the repository root:

```bash
cd Source/web && bun start
```

**3. Open http://localhost:3000.**

`bun start` installs the dependencies, downloads and cleans the dataset on the first run (about a minute), starts the Python API on port 8000 and serves the web app on port 3000. Stop it with Ctrl+C. `bun dev` does the same with hot reload.

The app opens with a short onboarding: set your wishes (including a location) or explore the market first. **Assess** checks one listing against your wishes and the market: paste an ad or fill in the form, or pick a demo listing (the use cases UC1–UC5 of the report). You can save listings, **Compare** up to four saved or demo listings, and **Market** shows the 2019 asking rents of a city or state.

The API alone: from `Source/`, run `uv run uvicorn api.main:app --port 8000`. Interactive docs are at http://localhost:8000/docs. Endpoints: `POST /api/assess`, `POST /api/compare`, `POST /api/parse`, `GET /api/meta`, `GET /api/use-cases`, `GET /api/market`. The API holds no decision logic: every result comes from one call to `assess()`.

Stack: Bun fullstack server (`/api/*` is proxied to Python), React 19, TypeScript, Tailwind CSS v4, shadcn/ui components on Radix, Recharts and Leaflet.

### Python

From Python, the whole assessment is one call:

```python
from rentwise import assess, Listing, Preference, RidgeKnnPriceAssessor
from rentwise.data import load_listings

listing = Listing(price=1200, square_feet=950, bedrooms=2, bathrooms=2.0,
                  cityname="Houston", state="TX", amenities={"amenity_parking"},
                  cats_allowed=True, dogs_allowed=None)
prefs = [Preference("budget", 1400, 0.8), Preference("dogs", weight=1.0)]
result = assess(listing, prefs, RidgeKnnPriceAssessor(load_listings()))
print(result.recommendation, result.reasons)
```

`RidgeKnnPriceAssessor` (`rentwise/price.py`) is the price assessment A1 (report, Chapter 5): Ridge regression on log(price) estimates the reference rent, and KNN retrieves the 10 most similar listings (same city, or the state if the city has fewer than 10) and judges whether the evidence is sufficient (10 comparables and mean distance at most `MAX_MEAN_DISTANCE`). Any class with `assess(listing) -> PriceAssessment` can replace it (the `PriceAssessor` protocol).

## Proposed methods and tools

The initial proposal is to investigate:

- **K-Nearest Neighbors (KNN):** retrieve similar apartment listings.
- **Regression models:** estimate an expected asking rent; compare a simple baseline with models such as Random Forest.
- **Weighted Sum Model (WSM):** combine the user's weighted preferences into a personal-fit score. Each preference is satisfied to a degree between 0 and 1 (for example, satisfaction decreases gradually as the rent exceeds the budget), so a small shortfall on one preference can be offset by others.
- **Rule-based checks:** apply the veto of non-negotiable preferences (weight 1.0) and the rules that turn price position and personal fit into a recommendation. Preferences the listing does not state (such as an unstated pet policy) are excluded from the score and flagged instead of counted as failed.
- **Python, Pandas, NumPy and Scikit-learn:** data preparation and modelling.
- **Streamlit:** prototype user interface.

These are proposed choices and should be validated against the dataset during exploration.

## Documentation

See [`data_and_tools_selection.md`](data_and_tools_selection.md) for the data, expert-knowledge research areas, proposed methods and tool selection.
