"""Read a listing from pasted ad text or a link (best effort, rule based).

Not part of the decision model: it only fills in the listing form. Every
field it cannot find is reported as missing so the user can complete it.
"""

import html
import re
import urllib.request

from rentwise.preferences import AMENITY_CRITERIA

# Words that signal an amenity in an ad.
AMENITY_WORDS = {
    "amenity_ac": r"\b(a/?c|air[- ]?condition(ing|ed)?|central air)\b",
    "amenity_alarm": r"\balarm\b|security system",
    "amenity_basketball": r"basketball",
    "amenity_cable_or_satellite": r"\bcable\b|satellite",
    "amenity_clubhouse": r"club ?house",
    "amenity_dishwasher": r"dish ?washer",
    "amenity_doorman": r"door ?man|concierge",
    "amenity_elevator": r"elevator",
    "amenity_fireplace": r"fire ?place",
    "amenity_garbage_disposal": r"garbage disposal|disposal",
    "amenity_gated": r"\bgated\b",
    "amenity_golf": r"\bgolf\b",
    "amenity_gym": r"\bgym\b|fitness",
    "amenity_hot_tub": r"hot ?tub|jacuzzi|\bspa\b",
    "amenity_internet_access": r"internet|wi-?fi|broadband",
    "amenity_luxury": r"luxury",
    "amenity_parking": r"parking|garage|carport",
    "amenity_patio_deck": r"patio|\bdeck\b|balcony",
    "amenity_playground": r"playground",
    "amenity_pool": r"\bpool\b|swimming",
    "amenity_refrigerator": r"refrigerator|fridge",
    "amenity_storage": r"storage",
    "amenity_tennis": r"tennis",
    "amenity_tv": r"\btv\b|television",
    "amenity_view": r"\bviews?\b",
    "amenity_washer_dryer": r"washer|dryer|\bw/d\b|laundry",
    "amenity_wood_floors": r"(hard)?wood floor",
}
assert set(AMENITY_WORDS) == set(AMENITY_CRITERIA)

US_STATES = {
    "alabama": "AL", "alaska": "AK", "arizona": "AZ", "arkansas": "AR", "california": "CA",
    "colorado": "CO", "connecticut": "CT", "delaware": "DE", "florida": "FL", "georgia": "GA",
    "hawaii": "HI", "idaho": "ID", "illinois": "IL", "indiana": "IN", "iowa": "IA",
    "kansas": "KS", "kentucky": "KY", "louisiana": "LA", "maine": "ME", "maryland": "MD",
    "massachusetts": "MA", "michigan": "MI", "minnesota": "MN", "mississippi": "MS",
    "missouri": "MO", "montana": "MT", "nebraska": "NE", "nevada": "NV", "new hampshire": "NH",
    "new jersey": "NJ", "new mexico": "NM", "new york": "NY", "north carolina": "NC",
    "north dakota": "ND", "ohio": "OH", "oklahoma": "OK", "oregon": "OR", "pennsylvania": "PA",
    "rhode island": "RI", "south carolina": "SC", "south dakota": "SD", "tennessee": "TN",
    "texas": "TX", "utah": "UT", "vermont": "VT", "virginia": "VA", "washington": "WA",
    "west virginia": "WV", "wisconsin": "WI", "wyoming": "WY", "district of columbia": "DC",
}


def fetch_text(url: str) -> str:
    """Download a page and strip it to plain text. Many listing sites block this."""
    if not re.match(r"^https?://", url):
        raise ValueError("The link must start with http:// or https://")
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (RentWise demo)"})
    with urllib.request.urlopen(req, timeout=10) as r:  # noqa: S310 (user-given link)
        raw = r.read(2_000_000).decode(r.headers.get_content_charset() or "utf-8", "replace")
    raw = re.sub(r"(?is)<(script|style|noscript)\b.*?</\1>", " ", raw)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", raw)))


def _number(s: str) -> float:
    return float(s.replace(",", ""))


def _pet(text: str, animal: str) -> bool | None:
    if re.search(rf"\bno {animal}s?\b|{animal}s? not allowed|no pets", text):
        return False
    if re.search(rf"{animal}s?( and \w+s?)? (are )?(allowed|ok|okay|welcome|friendly)|{animal}[- ]friendly"
                 rf"|\w+s? and {animal}s? (are )?(allowed|ok|okay|welcome)"
                 r"|pets? (are )?(allowed|ok|okay|welcome)|pet[- ]friendly", text):
        return True
    return None


def parse_listing(text: str, cities: dict[str, list[str]]) -> dict:
    """Extract listing fields from ad text. `cities`: state -> city names in the data."""
    low = text.lower()
    found: dict = {}

    prices = [_number(m) for m in re.findall(r"\$\s?(\d{1,2},?\d{3}|\d{3,5})(?![\d,])", text)]
    prices = [p for p in prices if 200 <= p <= 20000]
    if prices:
        found["price"] = prices[0]
    m = re.search(r"(\d{1,2},?\d{3}|\d{3,4})\s*(sq\.?\s*f(ee)?t|sqft|square\s*f(ee|oo)t|ft²|sf\b)", low)
    if m:
        found["square_feet"] = _number(m.group(1))
    if re.search(r"\bstudio\b", low):
        found["bedrooms"] = 0
    m = re.search(r"(\d+)\s*(-\s*)?(bd|bds|bed|beds|bedrooms?|br)\b", low)
    if m:
        found["bedrooms"] = int(m.group(1))
    m = re.search(r"(\d+(\.\d)?)\s*(-\s*)?(ba|bath|baths|bathrooms?)\b", low)
    if m:
        found["bathrooms"] = float(m.group(1))

    # Location: "City, ST" or "City, State name" with a city that is in the data.
    for city, st in re.findall(r"([A-Z][A-Za-z.' -]{1,40}?),\s*([A-Z]{2}|[A-Z][a-z]+(?: [A-Z][a-z]+)?)\b", text):
        st = US_STATES.get(st.lower(), st)
        match = next((c for c in cities.get(st, []) if c.lower() == city.strip().lower()), None)
        if match:
            found["cityname"], found["state"] = match, st
            break
    else:  # a known city name anywhere in the text (longest first)
        for st, names in cities.items():
            for c in sorted(names, key=len, reverse=True):
                if len(c) > 4 and re.search(rf"\b{re.escape(c.lower())}\b", low):
                    found["cityname"], found["state"] = c, st
                    break
            if "cityname" in found:
                break

    cats, dogs = _pet(low, "cat"), _pet(low, "dog")
    if cats is not None:
        found["cats_allowed"] = cats
    if dogs is not None:
        found["dogs_allowed"] = dogs
    amenities = sorted(c for c, pat in AMENITY_WORDS.items() if re.search(pat, low))
    if amenities:
        found["amenities"] = amenities

    required = ["price", "square_feet", "bedrooms", "bathrooms", "cityname"]
    return {"found": found, "missing": [f for f in required if f not in found]}
