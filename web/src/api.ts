export type Listing = {
  price: number; square_feet: number; bedrooms: number; bathrooms: number;
  cityname: string; state: string; amenities: string[] | null;
  cats_allowed: boolean | null; dogs_allowed: boolean | null;
};
export type Preference = { criterion: string; target: number | null; weight: number; place?: string | null };
export type ParseResult = { found: Partial<Listing>; missing: string[] };
export type Criterion = { criterion: string; label: string };
export type Meta = {
  states: Record<string, { city: string; n: number }[]>;
  numeric_criteria: Criterion[]; amenities: Criterion[]; pets: Criterion[];
  config: Record<string, number>; caveat: string; n_listings: number;
};
export type UseCase = { id: string; name: string; steps: { label: string; listing: Listing; preferences: Preference[] }[] };
export type Comparable = Omit<Listing, "amenities"> & {
  id: string; title: string; latitude: number | null; longitude: number | null; distance: number; amenities: string[] | null;
};
export type Recommendation = "Shortlist" | "Review" | "Skip";
export type Assessment = {
  listing: Listing; recommendation: Recommendation; rule: string; reasons: string[]; summary: string[];
  fit: {
    score: number | null;
    breakdown: { criterion: string; label: string; weight: number; non_negotiable: boolean; satisfaction: number | null; normalised_weight: number; contribution: number }[];
    unverifiable: string[]; vetoes: string[]; limiting: string[];
  };
  price: {
    asking_rent: number; reference_rent: number | null; gap: number | null;
    position: "below" | "in_line" | "moderately_above" | "significantly_above" | null;
    n_comparables: number; evidence_sufficient: boolean; level: "city" | "state" | "none";
    mean_distance: number | null; method: string; bands: { in_line: number; moderate: number };
    drivers: { baseline_rent: number; reference_rent: number; items: { feature: string; factor: number; effect_usd: number }[] };
    comparables_summary: { n?: number; median?: number; low?: number; high?: number; cheaper_share?: number; median_sqft?: number };
    comparables: Comparable[];
  };
  prognosis: {
    options: { action: string; label: string; consequences: { utility: string; utility_name: string; text: string }[] }[];
    uncertainty: string[]; scope: string;
  };
  caveat: string;
};
export type Market = {
  scope: "city" | "state"; state: string; city: string | null; n: number;
  median_price: number | null; p25: number | null; p75: number | null; median_ppsf: number | null;
  pets: { cats: number | null; dogs: number | null };
  histogram: { edges: number[]; counts: number[] };
  by_bedrooms: { bedrooms: number; n: number; median_price: number; median_sqft: number; median_ppsf: number }[];
  amenity_share: { criterion: string; label: string; share: number }[];
  scatter: { square_feet: number; price: number; bedrooms: number }[];
};

async function call<T>(path: string, body?: unknown): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(path, body === undefined ? undefined : {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
    });
    if (r.status === 503 && attempt < 20) { await new Promise((ok) => setTimeout(ok, 1000)); continue; }
    if (!r.ok) {
      const e = await r.json().catch(() => ({}));
      throw new Error(typeof e.detail === "string" ? e.detail : `Request failed (${r.status})`);
    }
    return r.json();
  }
}

export const api = {
  meta: () => call<Meta>("/api/meta"),
  useCases: () => call<UseCase[]>("/api/use-cases"),
  assess: (listing: Listing, preferences: Preference[]) => call<Assessment>("/api/assess", { listing, preferences }),
  compare: (listings: Listing[], preferences: Preference[]) => call<Assessment[]>("/api/compare", { listings, preferences }),
  parse: (input: { text?: string; url?: string }) => call<ParseResult>("/api/parse", input),
  market: (state: string, city?: string, bedrooms?: number) => {
    const q = new URLSearchParams({ state });
    if (city) q.set("city", city);
    if (bedrooms != null) q.set("bedrooms", String(bedrooms));
    return call<Market>(`/api/market?${q}`);
  },
};
