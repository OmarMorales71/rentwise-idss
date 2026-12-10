import * as React from "react";
import { api, type Assessment, type Listing, type Meta, type Preference, type UseCase } from "./api";

export const EMPTY_LISTING: Listing = {
  price: 0, square_feet: 0, bedrooms: 1, bathrooms: 1, cityname: "", state: "",
  amenities: null, cats_allowed: null, dogs_allowed: null,
};
export type Saved = { id: string; name: string; listing: Listing };
const load = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const keep = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
export const listingName = (l: Listing) => `${l.bedrooms === 0 ? "Studio" : `${l.bedrooms} bd`} · ${l.cityname || l.state} · $${l.price.toLocaleString("en-US")}`;

type State = {
  meta: Meta | null; useCases: UseCase[]; error: string | null;
  listing: Listing; setListing: (l: Listing) => void;
  prefs: Preference[]; setPrefs: (p: Preference[]) => void;
  result: Assessment | null; loading: boolean; run: (l?: Listing, p?: Preference[]) => Promise<void>;
  compare: Saved[]; setCompare: (l: Saved[]) => void;
  saved: Saved[]; save: (name?: string) => void; unsave: (id: string) => void;
  listingName: string | null; setListingName: (n: string | null) => void;
  tab: string; setTab: (t: string) => void;
  onboarding: number | null; setOnboarding: (s: number | null) => void;
};
const Ctx = React.createContext<State | null>(null);
export const useApp = () => React.useContext(Ctx)!;

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [meta, setMeta] = React.useState<Meta | null>(null);
  const [useCases, setUseCases] = React.useState<UseCase[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [listing, setListing] = React.useState(EMPTY_LISTING);
  const [name, setListingName] = React.useState<string | null>(null);
  const [prefs, setPrefs] = React.useState<Preference[]>([]);
  const [saved, setSaved] = React.useState<Saved[]>(() => load("rentwise.saved", []));
  React.useEffect(() => keep("rentwise.saved", saved), [saved]);
  const save = (n?: string) => { const nm = n ?? name ?? listingName(listing); setListingName(nm); setSaved((s) => [...s, { id: `${Date.now()}`, name: nm, listing }]); };
  const unsave = (id: string) => setSaved((s) => s.filter((x) => x.id !== id));
  const [result, setResult] = React.useState<Assessment | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [compare, setCompare] = React.useState<Saved[]>([]);
  const [tab, setTab] = React.useState("assess");
  const [onboarding, setOnboarding] = React.useState<number | null>(0);

  const run = React.useCallback(async (l = listing, p = prefs) => {
    if (!(l.price > 0 && l.square_feet > 0 && l.state)) { setResult(null); return; } // not filled in yet
    setLoading(true); setError(null);
    try { setResult(await api.assess(l, p)); } catch (e) { setResult(null); const m = (e as Error).message; setError(m === "Failed to fetch" ? "Can't reach the RentWise API. Is it running on port 8000?" : m); }
    finally { setLoading(false); }
  }, [listing, prefs]);

  React.useEffect(() => {
    api.meta().then(setMeta).catch((e) => setError(e.message));
    api.useCases().then(setUseCases).catch(() => {});
  }, []);

  // Live re-assessment: re-run 500 ms after the last change to the listing or the wishes.
  React.useEffect(() => {
    const t = setTimeout(() => run(listing, prefs), 500);
    return () => clearTimeout(t);
  }, [listing, prefs]);

  return (
    <Ctx.Provider value={{ meta, useCases, error, listing, setListing, prefs, setPrefs, result, loading, run, compare, setCompare, tab, setTab, onboarding, setOnboarding, saved, save, unsave, listingName: name, setListingName }}>
      {children}
    </Ctx.Provider>
  );
}
