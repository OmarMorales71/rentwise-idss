import { Info } from "lucide-react";
import { AppProvider, useApp } from "./store";
import { Tabs, TabsContent, TabsList, TabsTrigger, Tip } from "@/components/ui";
import { AssessPage } from "./pages/Assess";
import { ComparePage } from "./pages/Compare";
import { MarketPage } from "./pages/Market";
import { Onboarding } from "./pages/Onboarding";

function Shell() {
  const { tab, setTab, meta, error, compare, saved, onboarding, setOnboarding, prefs, setPrefs, listing, setListing } = useApp();
  if (onboarding != null) return <Onboarding key={onboarding} startAt={onboarding} onDone={(t) => {
    setOnboarding(null); setTab(t);
    const loc = prefs.find((p) => p.criterion === "location")?.place;
    if (loc && !listing.state) { const i = loc.lastIndexOf(","); setListing({ ...listing, state: i < 0 ? loc : loc.slice(i + 1).trim(), cityname: i < 0 ? "" : loc.slice(0, i).trim() }); }
  }} />;
  return (
    <Tabs value={tab} onValueChange={setTab} className="min-h-screen">
      <header className="sticky top-0 z-[1000] border-b bg-background">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <button type="button" onClick={() => { setPrefs([]); setOnboarding(0); }} className="cursor-pointer font-semibold tracking-tight">RentWise</button>
          <TabsList className="ml-auto sm:ml-8">
            <TabsTrigger value="assess">Assess</TabsTrigger>
            <TabsTrigger value="compare">Compare{(compare.length > 0 || saved.length > 0) && <span className="rounded-full bg-primary px-1.5 text-[10px] leading-4 text-primary-foreground">{compare.length || saved.length}</span>}</TabsTrigger>
            <TabsTrigger value="market">Market</TabsTrigger>
          </TabsList>
          <Tip content={meta?.caveat ?? ""}>
            <button className="ml-auto hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex"><Info className="size-3.5" />{meta ? `${meta.n_listings.toLocaleString()} US listings · 2019` : "Loading data…"}</button>
          </Tip>
        </div>
      </header>
      {error && <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6"><div className="rounded-md border border-bad/30 bg-bad/5 px-4 py-2 text-sm text-bad">{error}</div></div>}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <TabsContent value="assess"><AssessPage /></TabsContent>
        <TabsContent value="compare"><ComparePage /></TabsContent>
        <TabsContent value="market"><MarketPage /></TabsContent>
      </main>
    </Tabs>
  );
}

export function App() {
  return <AppProvider><Shell /></AppProvider>;
}
