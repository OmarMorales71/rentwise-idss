import * as React from "react";
import { Columns3, Loader2 } from "lucide-react";
import { useApp } from "@/store";
import { Button, Card, CardBody, CardHeader, NativeSelect, Skeleton, Stat } from "@/components/ui";
import { ListingForm } from "@/components/forms";
import { wishText } from "@/pages/Onboarding";
import { Lock } from "lucide-react";
import { ComparablesCard, DriversCard, FitCard, NextStepsCard, POSITION_LABEL, PriceCard, Verdict } from "@/components/results";
import { demoName, pct, usd } from "@/lib";

function Presets() {
  const { useCases, setListing, prefs, run } = useApp();
  const [key, setKey] = React.useState("");
  const options = useCases.flatMap((uc) => uc.steps.map((s, i) => ({ key: `${uc.id}:${i}`, s, full: `${uc.id} · ${uc.name}${uc.steps.length > 1 ? ` — ${s.label}` : ""}` }))).map((o, n) => ({ ...o, label: demoName(o.key.split(":")[0], +o.key.split(":")[1], n) }));
  if (!options.length) return null;
  return (
    <div>
      <NativeSelect value={key || options[0].key} onChange={(e) => {
        const o = options.find((x) => x.key === e.target.value); if (!o) return;
        setKey(o.key);
        setListing(o.s.listing); run(o.s.listing, prefs);
      }}>
        {options.map((o) => <option key={o.key} value={o.key} title={o.full}>{o.label}</option>)}
      </NativeSelect>
    </div>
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

export function AssessPage() {
  const { meta, listing, setListing, prefs, setOnboarding, result, loading, run, compare, setCompare, setTab } = useApp();
  const inCompare = compare.some((c) => JSON.stringify(c) === JSON.stringify(listing));
  return (
    <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      <aside className="space-y-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pb-4 lg:pr-1">
        <Presets />
        <Card>
          <CardHeader title="Listing" />
          <CardBody><ListingForm meta={meta} value={listing} onChange={setListing} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Your wishes" action={<Button size="sm" variant="outline" onClick={() => setOnboarding(1)}>Edit</Button>} />
          <CardBody className="pt-3">
            <ul className="space-y-1.5 text-sm">
              {[...prefs].sort((a, b) => b.weight - a.weight).map((p) => (
                <li key={p.criterion} className="flex items-center gap-1.5 capitalize">{p.weight >= 1 && <Lock className="size-3 text-muted-foreground" />}{wishText(p, meta)}</li>
              ))}
            </ul>
          </CardBody>
        </Card>
        <div className="sticky bottom-0 flex gap-2 bg-background py-2">
          <Button size="default" className="flex-1" onClick={() => run()} disabled={loading}>
            {loading && <Loader2 className="animate-spin" />}Assess
          </Button>
          <Button size="default" variant="outline" disabled={inCompare || compare.length >= 4} title="Add to comparison"
            onClick={() => { setCompare([...compare, listing]); setTab("compare"); }}><Columns3 /></Button>
        </div>
      </aside>

      <section className="min-w-0 space-y-4">
        {!result ? (
          <div className="space-y-4"><Skeleton className="h-40" /><Skeleton className="h-24" /><Skeleton className="h-72" /></div>
        ) : (
          <div className={loading ? "opacity-60 transition" : "transition"}>
            <div className="space-y-4">
              <Verdict r={result} />
              <Kpis />
              <div className="grid gap-4 xl:grid-cols-2">
                <PriceCard r={result} />
                <FitCard r={result} />
              </div>
              <DriversCard r={result} />
              <ComparablesCard r={result} />
              <NextStepsCard r={result} />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
