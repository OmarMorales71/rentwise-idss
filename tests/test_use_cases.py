"""The use cases of the report (Chapter 8) and the demo presets give the
documented recommendation. Needs the clean dataset; skipped when it is missing
(build it with: uv run python scripts/clean_dataset.py)."""

import pytest

from rentwise import RidgeKnnPriceAssessor, assess
from rentwise.data import CLEAN_CSV, load_listings
from rentwise.examples import USE_CASES

pytestmark = pytest.mark.skipif(not CLEAN_CSV.exists(), reason="clean dataset not built")

# (use case, step index) -> (recommendation, rule), as reported in Chapter 8.
EXPECTED = {
    ("UC1", 0): ("Shortlist", "R4"),
    ("UC2", 0): ("Review", "R3"),
    ("UC2", 1): ("Shortlist", "R4"),
    ("UC2", 2): ("Skip", "R1"),
    ("UC3", 0): ("Skip", "R2"),
    ("UC4", 0): ("Skip", "R1"),
    ("UC4", 1): ("Shortlist", "R4"),
    ("UC5", 0): ("Review", "R3"),
}


@pytest.fixture(scope="module")
def assessor():
    return RidgeKnnPriceAssessor(load_listings())


def test_every_step_is_covered():
    steps = {(uc.id, i) for uc in USE_CASES for i in range(len(uc.steps))}
    assert steps == set(EXPECTED)


@pytest.mark.parametrize("uc_id, i", sorted(EXPECTED))
def test_use_case_outcome(assessor, uc_id, i):
    step = next(uc for uc in USE_CASES if uc.id == uc_id).steps[i]
    result = assess(step.listing, step.preferences, assessor)
    assert (result.recommendation, result.rule) == EXPECTED[(uc_id, i)]
