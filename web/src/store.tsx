import * as React from "react";
import { api, type Assessment, type Listing, type Meta, type Preference, type UseCase } from "./api";

export const DEFAULT_LISTING: Listing = {
  price: 1200, square_feet: 950, bedrooms: 2, bathrooms: 2, cityname: "Houston", state: "TX",
  amenities: ["amenity_parking", "amenity_pool", "amenity_gym"], cats_allowed: true, dogs_allowed: true,
};
export const DEFAULT_PREFS: Preference[] = [
  { criterion: "budget", target: 1400, weight: 0.8 },
  { criterion: "square_feet", target: 900, weight: 0.5 },
  { criterion: "bedrooms", target: 2, weight: 1 },
  { criterion: "bathrooms", target: 1.5, weight: 0.3 },
  { criterion: "amenity_parking", target: null, weight: 0.6 },
];

type State = {
  meta: Meta | null; useCases: UseCase[]; error: string | null;
  listing: Listing; setListing: (l: Listing) => void;
  prefs: Preference[]; setPrefs: (p: Preference[]) => void;
  result: Assessment | null; loading: boolean; run: (l?: Listing, p?: Preference[]) => Promise<void>;
  compare: Listing[]; setCompare: (l: Listing[]) => void;
  tab: string; setTab: (t: string) => void;
  onboarding: number | null; setOnboarding: (s: number | null) => void;
};
const Ctx = React.createContext<State | null>(null);
export const useApp = () => React.useContext(Ctx)!;

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [meta, setMeta] = React.useState<Meta | null>(null);
  const [useCases, setUseCases] = React.useState<UseCase[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [listing, setListing] = React.useState(DEFAULT_LISTING);
  const [prefs, setPrefs] = React.useState(DEFAULT_PREFS);
  const [result, setResult] = React.useState<Assessment | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [compare, setCompare] = React.useState<Listing[]>([]);
  const [tab, setTab] = React.useState("assess");
  const [onboarding, setOnboarding] = React.useState<number | null>(0);

  const run = React.useCallback(async (l = listing, p = prefs) => {
    if (!(l.price > 0 && l.square_feet > 0 && l.cityname.trim())) return; // still typing
    setLoading(true); setError(null);
    try { setResult(await api.assess(l, p)); } catch (e) { setResult(null); const m = (e as Error).message; setError(m === "Failed to fetch" ? "Can't reach the RentWise API. Is it running on port 8000?" : m); }
    finally { setLoading(false); }
  }, [listing, prefs]);

  React.useEffect(() => {
    api.meta().then(setMeta).catch((e) => setError(e.message));
    api.useCases().then((u) => { setUseCases(u); const s0 = u[0]?.steps[0]; if (s0) { setListing(s0.listing); setPrefs(s0.preferences); } }).catch(() => {});
  }, []);

  // Live re-assessment: re-run 500 ms after the last change to the listing or the wishes.
  React.useEffect(() => {
    const t = setTimeout(() => run(listing, prefs), 500);
    return () => clearTimeout(t);
  }, [listing, prefs]);

  return (
    <Ctx.Provider value={{ meta, useCases, error, listing, setListing, prefs, setPrefs, result, loading, run, compare, setCompare, tab, setTab, onboarding, setOnboarding }}>
      {children}
    </Ctx.Provider>
  );
}
