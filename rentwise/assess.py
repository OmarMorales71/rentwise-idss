"""Single entry point of the IDSS: assess one listing for one renter."""

from dataclasses import dataclass

from rentwise.fit import FitResult, personal_fit
from rentwise.preferences import Listing, Preference
from rentwise.price import PriceAssessment, PriceAssessor
from rentwise.prognosis import Prognosis, prognosis
from rentwise.rules import Recommendation, recommend


@dataclass
class Assessment:
    recommendation: Recommendation   # "Shortlist", "Review" or "Skip"
    rule: str                        # rule that decided the class: "R1".."R4"
    reasons: list[str]
    fit: FitResult
    price: PriceAssessment
    prognosis: Prognosis             # consequences of each option of D2


def assess(listing: Listing, preferences: list[Preference],
           price_assessor: PriceAssessor) -> Assessment:
    """Analysis (A1, A2) -> synthesis (A3) -> prognosis."""
    price = price_assessor.assess(listing)
    fit = personal_fit(listing, preferences)
    rec, rule, reasons = recommend(fit, price, listing.price)
    outlook = prognosis(rec, rule, fit, price, listing.price)
    return Assessment(rec, rule, reasons, fit, price, outlook)
