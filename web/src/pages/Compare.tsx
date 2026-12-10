import * as React from "react";
import { Crown, Loader2, Plus, Trash2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api, type Assessment, type Listing } from "@/api";
import { useApp } from "@/store";
import { Badge, Button, Card, CardBody, CardHeader } from "@/components/ui";
import { ListingForm } from "@/components/forms";
import { POSITION_LABEL, REC } from "@/components/results";
import { cn, num, pct, usd } from "@/lib";

const RANK = { Shortlist: 0, Review: 1, Skip: 2 };
const name = (l: Listing, i: number) => `#${i + 1} ${l.cityname}`;

export function ComparePage() {
  const { meta, compare, setCompare, listing, prefs, useCases, setListing, setTab } = useApp();
  const [results, setResults] = React.useState<Assessment[] | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);

  const runCompare = async (ls = compare) => {
    if (!ls.length) return setResults(null);
    setLoading(true); setErr(null);
    try { setResults(await api.compare(ls, prefs)); } catch (e) { setErr((e as Error).message); } finally { setLoading(false); }
  };
  React.useEffect(() => { runCompare(); }, [compare.length]);

  const best = results && results.length > 1
    ? results.map((r, i) => ({ i, k: RANK[r.recommendation] * 10 - (r.fit.score ?? 0) + (r.price.gap ?? 0) / 10 })).sort((a, b) => a.k - b.k)[0].i
    : null;
  const criteria = results?.[0]?.fit.breakdown ?? [];

  const addDemo = () => {
    const ls = useCases.slice(0, 3).map((u) => u.steps[0].listing);
    setCompare(ls.slice(0, 4 - compare.length).length ? [...compare, ...ls].slice(0, 4) : compare);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Compare</h1>
          <p className="text-sm text-muted-foreground">Up to 4 flats, same wishes as Assess.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={addDemo} disabled={compare.length >= 4}>Add demo flats</Button>
          <Button variant="outline" onClick={() => setCompare([...compare, listing])} disabled={compare.length >= 4}><Plus />Add current</Button>
        </div>
      </div>

      {compare.length === 0 ? (
        <Card><CardBody className="py-16 text-center text-sm text-muted-foreground">No flats yet.</CardBody></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {compare.map((l, i) => {
            const r = results?.[i];
            const v = r ? REC[r.recommendation] : null;
            return (
              <Card key={i} className={cn("relative", best === i && "border-foreground")}>
                {best === i && <Badge className="absolute -top-2.5 left-4 bg-card text-foreground"><Crown className="size-3" />Best match</Badge>}
                <CardHeader title={name(l, i)} description={v ? <Badge tone={v.tone}>{r!.recommendation}</Badge> : "…"}
                  action={<div className="flex gap-1">
                    <Button size="icon" variant="ghost" title="Open in Assess" onClick={() => { setListing(l); setTab("assess"); }}>↗</Button>
                    <Button size="icon" variant="ghost" title="Remove" onClick={() => { setCompare(compare.filter((_, j) => j !== i)); }}><Trash2 /></Button>
                  </div>} />
                <CardBody><ListingForm compact meta={meta} value={l} onChange={(nl) => setCompare(compare.map((x, j) => (j === i ? nl : x)))} /></CardBody>
              </Card>
            );
          })}
        </div>
      )}

      {compare.length > 0 && (
        <div className="flex justify-end">
          <Button onClick={() => runCompare()} disabled={loading}>{loading && <Loader2 className="animate-spin" />}Update comparison</Button>
        </div>
      )}
      {err && <p className="text-sm text-bad">{err}</p>}

      {results && results.length > 0 && (
        <>
          <Card>
            <CardHeader title="Side by side" />
            <CardBody className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-muted-foreground"><th className="py-2 text-left font-medium" />{results.map((r, i) => <th key={i} className={cn("px-3 py-2 text-right font-semibold text-foreground", best === i && "underline underline-offset-4")}>{name(r.listing, i)}</th>)}</tr>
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
                <BarChart data={results.map((r, i) => ({ name: name(r.listing, i), Asking: r.price.asking_rent, Estimate: Math.round(r.price.reference_rent ?? 0) }))}>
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
    </div>
  );
}

function Row({ label, cells, sub }: { label: string; cells: React.ReactNode[]; sub?: boolean }) {
  return (
    <tr>
      <td className={cn("pr-4 text-muted-foreground capitalize", sub && "pl-4 text-xs")}>{label}</td>
      {cells.map((c, i) => <td key={i} className="px-3 text-right tabular-nums">{c}</td>)}
    </tr>
  );
}
