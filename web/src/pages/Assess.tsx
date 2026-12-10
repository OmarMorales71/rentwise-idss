import * as React from "react";
import { Bookmark, BookmarkCheck, Columns3, FileText, Loader2, Lock } from "lucide-react";
import { api } from "@/api";
import { useApp } from "@/store";
import { Button, Card, CardBody, NativeSelect, Stat, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui";
import { ListingForm, PreferencesForm } from "@/components/forms";
import { ComparablesCard, DriversCard, FitCard, POSITION_LABEL, PriceCard, REC, Verdict } from "@/components/results";
import { demoName, pct, usd } from "@/lib";
import { wishText } from "@/pages/Onboarding";

/** All demo listings of the report's use cases, with short names. */
export function useDemos() {
  const { useCases } = useApp();
  return React.useMemo(() => useCases.flatMap((uc) => uc.steps.map((s, i) => ({ key: `${uc.id}:${i}`, s, full: `${uc.id} · ${uc.name}${uc.steps.length > 1 ? ` — ${s.label}` : ""}` })))
    .map((o, n) => ({ ...o, name: demoName(o.key.split(":")[0], +o.key.split(":")[1], n), listing: o.s.listing }))
    // Some use-case steps only change the wishes: list each distinct listing once.
    .filter((o, i, all) => all.findIndex((x) => JSON.stringify(x.listing) === JSON.stringify(o.listing)) === i), [useCases]);
}

const FIELD_NAMES: Record<string, string> = { price: "rent", square_feet: "floor area", bedrooms: "bedrooms", bathrooms: "bathrooms", cityname: "city" };

function PasteListing() {
  const { listing, setListing, setListingName } = useApp();
  const [text, setText] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const read = async () => {
    const t = text.trim(); if (!t) return;
    setBusy(true); setMsg(null);
    try {
      const isUrl = /^https?:\/\/\S+$/.test(t);
      const r = await api.parse(isUrl ? { url: t } : { text: t });
      setListing({ ...listing, ...r.found }); setListingName(null);
      setMsg(r.missing.length ? { ok: false, text: `Please fill in: ${r.missing.map((m) => FIELD_NAMES[m] ?? m).join(", ")}.` } : { ok: true, text: "Listing read. Check the fields below." });
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-2">
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3}
        placeholder="Paste the text of a listing or a link to it"
        className="w-full resize-y rounded-md border border-input bg-card px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40" />
      <div className="flex items-center gap-3">
        <Button size="sm" variant="outline" onClick={read} disabled={busy || !text.trim()}>{busy ? <Loader2 className="animate-spin" /> : <FileText />}Read listing</Button>
        {msg && <span className={msg.ok ? "text-xs text-muted-foreground" : "text-xs text-bad"}>{msg.text}</span>}
      </div>
    </div>
  );
}

function DemoPicker({ compact }: { compact?: boolean }) {
  const { setListing, setListingName } = useApp();
  const demos = useDemos();
  if (!demos.length) return null;
  return (
    <NativeSelect value="" className={compact ? "h-8 w-auto text-xs text-muted-foreground" : "w-auto"} onChange={(e) => {
      const d = demos.find((x) => x.key === e.target.value); if (!d) return;
      setListing(d.listing); setListingName(d.name);
    }}>
      <option value="" disabled>Or use a demo listing…</option>
      {demos.map((d) => <option key={d.key} value={d.key} title={d.full}>{d.name}</option>)}
    </NativeSelect>
  );
}

function Kpis() {
  const { result: r } = useApp();
  if (!r) return null;
  const p = r.price, pos = p.position;
  const tone = pos === "below" || pos === "in_line" ? "good" : pos === "moderately_above" ? "warn" : pos ? "bad" : undefined;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat label="Asking rent" value={usd(p.asking_rent)} sub={`${usd(p.asking_rent / r.listing.square_feet, 2)}/sq ft`} />
      <Stat label="Estimate" value={usd(p.reference_rent)} info="Typical 2019 asking rent for a flat like this (Ridge regression)." />
      <Stat label="Price position" value={pct(p.gap, true)} tone={tone} sub={pos ? POSITION_LABEL[pos] : "Not enough data"} />
      <Stat label="Personal fit" value={pct(r.fit.score)} tone={r.fit.score == null ? undefined : r.fit.score >= 0.7 ? "good" : r.fit.score >= 0.4 ? "warn" : "bad"} sub={`${r.fit.breakdown.filter((b) => (b.satisfaction ?? 0) >= 1).length}/${r.fit.breakdown.length} wishes met`} />
    </div>
  );
}

function ResultActions() {
  const { listing, saved, save, setTab, compare, setCompare, listingName } = useApp();
  const isSaved = saved.some((s) => JSON.stringify(s.listing) === JSON.stringify(listing));
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="text-sm font-medium">{listingName ?? "Your listing"}</div>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" disabled={isSaved} onClick={() => save()}>{isSaved ? <BookmarkCheck /> : <Bookmark />}{isSaved ? "Saved" : "Save"}</Button>
        <Button size="sm" onClick={() => {
          const same = (x: { listing: unknown }) => JSON.stringify(x.listing) === JSON.stringify(listing);
          if (!compare.some(same) && compare.length < 4)
            setCompare([...compare, saved.find(same) ?? { id: `cur-${Date.now()}`, name: listingName ?? "Your listing", listing }]);
          setTab("compare");
        }}><Columns3 />Compare</Button>
      </div>
    </div>
  );
}

export function AssessPage() {
  const { meta, listing, setListing, prefs, setPrefs, result, loading, setListingName } = useApp();
  const [side, setSide] = React.useState("listing");
  // Mobile: a "See result" bar while the result is below the form.
  const [resultVisible, setResultVisible] = React.useState(false);
  React.useEffect(() => {
    const el = document.getElementById("result"); if (!el) return;
    const io = new IntersectionObserver(([e]) => setResultVisible(e.isIntersecting), { rootMargin: "0px 0px -60% 0px" });
    io.observe(el); return () => io.disconnect();
  }, []);
  return (
    <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
      <aside className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pb-4 lg:pr-1">
        <Tabs value={side} onValueChange={setSide}>
          <TabsList className="mb-3 grid w-full grid-cols-2">
            <TabsTrigger value="listing" className="justify-center">Listing</TabsTrigger>
            <TabsTrigger value="wishes" className="justify-center">Your wishes{prefs.length > 0 && <span className="text-xs text-muted-foreground">{prefs.length}</span>}</TabsTrigger>
          </TabsList>
          <TabsContent value="listing">
            <Card><CardBody className="space-y-5">
              <PasteListing />
              <div className="border-t pt-4"><ListingForm meta={meta} value={listing} onChange={(l) => { setListing(l); setListingName(null); }} /></div>
              <div className="border-t pt-3"><DemoPicker compact /></div>
            </CardBody></Card>
          </TabsContent>
          <TabsContent value="wishes">
            <Card><CardBody>
              {prefs.length === 0 && <p className="pb-2 text-sm text-muted-foreground">No wishes yet. Without them RentWise only judges the price.</p>}
              <PreferencesForm meta={meta} value={prefs} onChange={setPrefs} listing={listing} />
            </CardBody></Card>
          </TabsContent>
        </Tabs>
      </aside>

      {result && !resultVisible && (
        <button type="button" onClick={() => document.getElementById("result")?.scrollIntoView({ behavior: "smooth" })}
          className="fixed inset-x-4 bottom-4 z-[1000] flex cursor-pointer items-center justify-between rounded-lg bg-primary px-4 py-3 text-sm font-medium text-primary-foreground shadow-lg lg:hidden">
          <span>{REC[result.recommendation].title}</span><span>See result ↓</span>
        </button>
      )}
      <section id="result" className="min-w-0 scroll-mt-16 space-y-4 pb-16 lg:pb-0">
        {!result ? (
          <Card><CardBody className="flex flex-col items-center gap-4 py-16 text-center">
            {loading ? <Loader2 className="size-6 animate-spin text-muted-foreground" /> : <>
              <div>
                <div className="text-lg font-semibold">Check a listing</div>
                <p className="mt-1 text-sm text-muted-foreground">Paste an ad or fill in rent, size and location on the left.</p>
              </div>
              <DemoPicker />
              {prefs.length > 0 && <div className="flex flex-wrap justify-center gap-1.5 pt-2">{[...prefs].sort((a, b) => b.weight - a.weight).map((p) => (
                <span key={p.criterion} className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs text-muted-foreground">{p.weight >= 1 && <Lock className="size-3" />}{wishText(p, meta)}</span>
              ))}</div>}
            </>}
          </CardBody></Card>
        ) : (
          <div className={loading ? "space-y-4 opacity-60 transition" : "space-y-4 transition"}>
            <ResultActions />
            <Verdict r={result} />
            <Kpis />
            <div className="grid gap-4 xl:grid-cols-2">
              <PriceCard r={result} />
              <FitCard r={result} />
            </div>
            <DriversCard r={result} />
            <ComparablesCard r={result} />
          </div>
        )}
      </section>
    </div>
  );
}
