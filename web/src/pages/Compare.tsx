import * as React from "react";
import { Check, Crown, Loader2, Trash2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api, type Assessment } from "@/api";
import { useApp, type Saved } from "@/store";
import { useDemos } from "@/pages/Assess";
import { Badge, Button, Card, CardBody, CardHeader } from "@/components/ui";
import { POSITION_LABEL, REC } from "@/components/results";
import { cap, cn, num, pct, usd } from "@/lib";

const RANK = { Shortlist: 0, Review: 1, Skip: 2 };
const MAX = 4;

function Pick({ item, on, onToggle, onDelete }: { item: Saved; on: boolean; onToggle: () => void; onDelete?: () => void }) {
  const l = item.listing;
  return (
    <div className={cn("flex items-center gap-3 rounded-md border px-3 py-2 text-sm transition", on && "border-foreground")}>
      <button type="button" onClick={onToggle} className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left">
        <span className={cn("grid size-4 shrink-0 place-items-center rounded border", on && "border-primary bg-primary text-primary-foreground")}>{on && <Check className="size-3" />}</span>
        <span className="min-w-0">
          <span className="block truncate font-medium">{item.name}</span>
          <span className="block text-xs text-muted-foreground">{usd(l.price)} · {l.bedrooms} bd · {num(l.square_feet)} sq ft · {l.cityname}, {l.state}</span>
        </span>
      </button>
      {onDelete && <button type="button" title="Remove from saved" onClick={onDelete} className="cursor-pointer text-muted-foreground hover:text-foreground"><Trash2 className="size-3.5" /></button>}
    </div>
  );
}

export function ComparePage() {
  const { compare, setCompare, prefs, saved, unsave, setTab, setListing, setListingName } = useApp();
  const demos = useDemos();
  const [results, setResults] = React.useState<Assessment[] | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);

  const key = (s: Saved) => JSON.stringify(s.listing);
  const isOn = (s: Saved) => compare.some((c) => key(c) === key(s));
  const toggle = (s: Saved) => setCompare(isOn(s) ? compare.filter((c) => key(c) !== key(s)) : compare.length < MAX ? [...compare, s] : compare);

  React.useEffect(() => {
    if (!compare.length) { setResults(null); return; }
    setLoading(true); setErr(null);
    api.compare(compare.map((c) => c.listing), prefs).then(setResults).catch((e) => setErr((e as Error).message)).finally(() => setLoading(false));
  }, [JSON.stringify(compare), JSON.stringify(prefs)]);

  const best = results && results.length > 1
    ? results.map((r, i) => ({ i, k: RANK[r.recommendation] * 10 - (r.fit.score ?? 0) + (r.price.gap ?? 0) / 10 })).sort((a, b) => a.k - b.k)[0].i
    : null;
  const criteria = results?.[0]?.fit.breakdown ?? [];
  const names = compare.map((c) => c.name);

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      <aside className="space-y-5">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Compare</h1>
          <p className="text-sm text-muted-foreground">Pick up to {MAX} listings. They are judged against your wishes.</p>
        </div>
        <div className="space-y-2">
          <div className="text-xs font-medium text-muted-foreground">Saved listings</div>
          {saved.length === 0 && <p className="text-sm text-muted-foreground">None yet. Use “Save” on the Assess page.</p>}
          {saved.map((s) => <Pick key={s.id} item={s} on={isOn(s)} onToggle={() => toggle(s)} onDelete={() => unsave(s.id)} />)}
        </div>
        {compare.filter((c) => c.id.startsWith("cur-") && !saved.some((s) => key(s) === key(c)) && !demos.some((x) => JSON.stringify(x.listing) === key(c))).map((c) => (
          <div key={c.id} className="space-y-2">
            <div className="text-xs font-medium text-muted-foreground">Current listing</div>
            <Pick item={c} on onToggle={() => toggle(c)} />
          </div>
        ))}
        <div className="space-y-2">
          <div className="text-xs font-medium text-muted-foreground">Demo listings</div>
          {demos.map((d) => <Pick key={d.key} item={{ id: d.key, name: d.name, listing: d.listing }} on={isOn({ id: d.key, name: d.name, listing: d.listing })} onToggle={() => toggle({ id: d.key, name: d.name, listing: d.listing })} />)}
        </div>
      </aside>

      <section className="order-first min-w-0 space-y-4 lg:order-none">
        {compare.length === 0 ? (
          <Card><CardBody className="py-16 text-center text-sm text-muted-foreground">Pick up to 4 listings below or on the left to compare them side by side.</CardBody></Card>
        ) : (
          <>
            {err && <p className="text-sm text-bad">{err}</p>}
            <div className={cn("grid gap-3 md:grid-cols-2 xl:grid-cols-4", loading && "opacity-60")}>
              {compare.map((c, i) => {
                const r = results?.[i];
                return (
                  <Card key={key(c)} className={cn("relative", best === i && "border-foreground")}>
                    {best === i && <Badge className="absolute -top-2.5 left-4 bg-card text-foreground"><Crown className="size-3" />Best match</Badge>}
                    <CardBody className="space-y-2 pt-5">
                      <div className="truncate text-sm font-medium" title={c.name}>{c.name}</div>
                      {r ? <Badge tone={REC[r.recommendation].tone}>{REC[r.recommendation].title}</Badge> : <Loader2 className="size-4 animate-spin text-muted-foreground" />}
                      <div className="flex gap-2 pt-1">
                        <Button size="sm" variant="outline" onClick={() => { setListing(c.listing); setListingName(c.name); setTab("assess"); }}>Open</Button>
                        <Button size="sm" variant="ghost" onClick={() => toggle(c)}>Remove</Button>
                      </div>
                    </CardBody>
                  </Card>
                );
              })}
            </div>

            {results && results.length === compare.length && (
              <>
                <Card>
                  <CardHeader title="Side by side" />
                  <CardBody className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-xs text-muted-foreground"><th className="py-2 text-left font-medium" />{results.map((_, i) => <th key={i} className={cn("max-w-40 truncate px-3 py-2 text-right font-semibold text-foreground", best === i && "underline underline-offset-4")}>{names[i]}</th>)}</tr>
                      </thead>
                      <tbody className="[&_td]:border-t [&_td]:py-2">
                        <Row label="Recommendation" cells={results.map((r) => <Badge tone={REC[r.recommendation].tone}>{r.recommendation}</Badge>)} />
                        <Row label="Asking rent" cells={results.map((r) => usd(r.price.asking_rent))} />
                        <Row label="Estimate" cells={results.map((r) => usd(r.price.reference_rent))} />
                        <Row label="Price position" cells={results.map((r) => <span>{pct(r.price.gap, true)} <span className="text-xs text-muted-foreground">{r.price.position ? POSITION_LABEL[r.price.position] : "few data"}</span></span>)} />
                        <Row label="Rent per sq ft" cells={results.map((r) => usd(r.listing.price / r.listing.square_feet, 2))} />
                        <Row label="Size" cells={results.map((r) => `${r.listing.bedrooms} bd · ${r.listing.bathrooms} ba · ${num(r.listing.square_feet)} sq ft`)} />
                        <Row label="Personal fit" cells={results.map((r) => <b>{pct(r.fit.score)}</b>)} />
                        {criteria.map((c) => (
                          <Row key={c.criterion} sub label={c.label} cells={results.map((r) => {
                            const s = r.fit.breakdown.find((b) => b.criterion === c.criterion)?.satisfaction;
                            return s == null ? <span className="text-xs text-muted-foreground">not stated</span> : <span className={s >= 1 ? "" : s > 0 ? "text-muted-foreground" : "text-bad"}>{pct(s)}</span>;
                          })} />
                        ))}
                      </tbody>
                    </table>
                  </CardBody>
                </Card>
                <Card>
                  <CardHeader title="Asking rent vs estimate" />
                  <CardBody className="h-64">
                    <ResponsiveContainer>
                      <BarChart data={results.map((r, i) => ({ name: names[i], Asking: r.price.asking_rent, Estimate: Math.round(r.price.reference_rent ?? 0) }))}>
                        <CartesianGrid vertical={false} stroke="var(--border)" />
                        <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} />
                        <YAxis tickFormatter={(v) => usd(v)} tickLine={false} axisLine={false} fontSize={11} width={64} />
                        <Tooltip formatter={(v) => usd(Number(v))} cursor={{ fill: "var(--muted)" }} />
                        <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                        <Bar dataKey="Asking" fill="var(--chart)" fillOpacity={0.85} radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Estimate" fill="var(--chart)" fillOpacity={0.3} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardBody>
                </Card>
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function Row({ label, cells, sub }: { label: string; cells: React.ReactNode[]; sub?: boolean }) {
  return (
    <tr>
      <td className={cn("pr-4 text-muted-foreground ", sub && "pl-4 text-xs")}>{cap(label)}</td>
      {cells.map((c, i) => <td key={i} className="px-3 text-right tabular-nums">{c}</td>)}
    </tr>
  );
}
