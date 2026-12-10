import * as React from "react";
import { CheckCircle2, CircleHelp, Lock, XCircle } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CircleMarker, MapContainer, TileLayer, Tooltip as MapTip } from "react-leaflet";
import type { Assessment } from "@/api";
import { Badge, Card, CardBody, CardHeader, InfoTip, Tip } from "@/components/ui";
import { cn, num, pct, usd } from "@/lib";

export const REC = {
  Shortlist: { tone: "good" as const, icon: CheckCircle2, title: "Shortlist it", color: "var(--good)" },
  Review: { tone: "warn" as const, icon: CircleHelp, title: "Review before deciding", color: "var(--warn)" },
  Skip: { tone: "bad" as const, icon: XCircle, title: "Skip it", color: "var(--bad)" },
};
export const POSITION_LABEL = { below: "Below market", in_line: "In line", moderately_above: "Moderately above", significantly_above: "Well above" } as const;
const POS_TONE = { below: "good", in_line: "good", moderately_above: "warn", significantly_above: "bad" } as const;
const RULE_TEXT: Record<string, string> = {
  R1: "A non-negotiable wish is not met",
  R2: "Price far above market or poor fit",
  R3: "Open questions or mixed signals",
  R4: "Good fit at a fair price",
};

export function Verdict({ r }: { r: Assessment }) {
  const v = REC[r.recommendation];
  const Icon = v.icon;
  return (
    <Card>
      <CardBody className="flex gap-4">
        <Icon className="mt-0.5 size-7 shrink-0" style={{ color: v.color }} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold tracking-tight">{v.title}</h2>
            <span className="text-sm text-muted-foreground">{RULE_TEXT[r.rule] ?? r.rule}</span>
            <InfoTip>
              <div className="mb-1 font-medium">Rules applied, in order (rule {r.rule} decided):</div>
              <ol className="list-decimal space-y-0.5 pl-4">{r.reasons.map((x) => <li key={x}>{x}</li>)}</ol>
            </InfoTip>
          </div>
          <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
            {r.summary.slice(0, 3).map((s) => <li key={s}>{s}</li>)}
          </ul>
        </div>
      </CardBody>
    </Card>
  );
}

/** Horizontal scale: asking rent vs the market bands around the reference rent. */
function PriceGauge({ r }: { r: Assessment }) {
  const p = r.price;
  if (p.reference_rent == null) return null;
  const ref = p.reference_rent, { in_line, moderate } = p.bands;
  const lo = ref * 0.5, hi = ref * (1 + moderate) * 1.25;
  const x = (v: number) => `${Math.min(100, Math.max(0, ((v - lo) / (hi - lo)) * 100))}%`;
  const seg = [
    { from: lo, to: ref * (1 - in_line), c: "bg-good/40", label: "Below" },
    { from: ref * (1 - in_line), to: ref * (1 + in_line), c: "bg-good/70", label: "In line" },
    { from: ref * (1 + in_line), to: ref * (1 + moderate), c: "bg-warn/70", label: "Moderately above" },
    { from: ref * (1 + moderate), to: hi, c: "bg-bad/60", label: "Well above" },
  ];
  return (
    <div className="pt-8 pb-6">
      <div className="relative h-2 rounded-full">
        {seg.map((s) => (
          <Tip key={s.label} content={`${s.label}: ${usd(s.from)} – ${usd(s.to)}`}>
            <div className={cn("absolute top-0 h-2 first:rounded-l-full last:rounded-r-full", s.c)} style={{ left: x(s.from), width: `calc(${x(s.to)} - ${x(s.from)})` }} />
          </Tip>
        ))}
        <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: x(ref) }}>
          <div className="h-5 w-px bg-foreground/50" />
          <div className="absolute top-6 -translate-x-1/2 whitespace-nowrap text-[11px] text-muted-foreground">Estimate {usd(ref)}</div>
        </div>
        <div className="absolute -top-7 -translate-x-1/2" style={{ left: x(p.asking_rent) }}>
          <div className="whitespace-nowrap rounded bg-foreground px-1.5 py-0.5 text-[11px] font-medium text-background">Asking {usd(p.asking_rent)}</div>
          <div className="mx-auto h-0 w-0 border-x-4 border-t-4 border-x-transparent border-t-foreground" />
        </div>
      </div>
    </div>
  );
}

export function PriceCard({ r }: { r: Assessment }) {
  const p = r.price;
  const pos = p.position;
  return (
    <Card>
      <CardHeader title="Is the price fair?"
        info={<>Estimate: Ridge regression on 2019 asking rents (floor area, rooms, city, state). The verdict is only given when kNN finds enough similar flats nearby. Based on {p.n_comparables} similar flats in {p.level === "city" ? r.listing.cityname : r.listing.state}.</>}
        action={pos ? <Badge tone={POS_TONE[pos]}>{POSITION_LABEL[pos]} · {pct(p.gap, true)}</Badge> : <Badge tone="warn">Not enough data</Badge>} />
      <CardBody className="pt-1"><PriceGauge r={r} /></CardBody>
    </Card>
  );
}

export function DriversCard({ r }: { r: Assessment }) {
  const d = r.price.drivers;
  const data = React.useMemo(() => {
    let run = d.baseline_rent;
    const rows: { name: string; base: number; value: number; effect: number; kind: string; factor?: number; label: string }[] = [
      { name: "Average flat", base: 0, value: d.baseline_rent, effect: d.baseline_rent, kind: "total", label: usd(d.baseline_rent) },
    ];
    for (const i of d.items) {
      const from = run; run += i.effect_usd;
      rows.push({ name: i.feature, base: Math.min(from, run), value: Math.abs(i.effect_usd), effect: i.effect_usd, kind: i.effect_usd >= 0 ? "up" : "down", factor: i.factor, label: Math.abs(i.effect_usd) < 1 ? "" : `${i.effect_usd > 0 ? "+" : "−"}${usd(Math.abs(i.effect_usd))}` });
    }
    rows.push({ name: "Estimate", base: 0, value: d.reference_rent, effect: d.reference_rent, kind: "total", label: usd(d.reference_rent) });
    return rows;
  }, [d]);
  const color = { total: "var(--chart)", up: "var(--bad)", down: "var(--good)" } as Record<string, string>;
  return (
    <Card>
      <CardHeader title="What drives the estimate"
        info="From the average flat in the data to this estimate. Red raises the rent, green lowers it. Ridge is linear in log rent, so each feature multiplies the rent by a fixed factor (hover a bar)." />
      <CardBody className="h-64 pt-2">
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 20, right: 8, left: 8, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} />
            <YAxis tickFormatter={(v) => usd(v)} tickLine={false} axisLine={false} fontSize={11} width={64} />
            <Tooltip cursor={{ fill: "var(--muted)" }} content={({ payload }) => {
              const x = payload?.[0]?.payload; if (!x) return null;
              return <div className="rounded-md border bg-card px-3 py-2 text-xs"><b>{x.name}</b><div>{x.kind === "total" ? usd(x.effect) : `${x.effect >= 0 ? "+" : "−"}${usd(Math.abs(x.effect))} (×${x.factor.toFixed(2)})`}</div></div>;
            }} />
            <Bar dataKey="base" stackId="a" fill="transparent" />
            <Bar dataKey="value" stackId="a" radius={[3, 3, 3, 3]}>
              {data.map((x) => <Cell key={x.name} fill={color[x.kind]} fillOpacity={x.kind === "total" ? 0.85 : 0.7} />)}
              <LabelList dataKey="label" position="top" fontSize={11} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardBody>
    </Card>
  );
}

export function FitCard({ r }: { r: Assessment }) {
  const f = r.fit;
  const rows = [...f.breakdown].sort((a, b) => b.weight - a.weight);
  const tone = f.score == null ? "neutral" : f.score >= 0.7 ? "good" : f.score >= 0.4 ? "warn" : "bad";
  return (
    <Card>
      <CardHeader title="How well it fits you"
        info="Each wish scores 0–100%. Fit = average weighted by importance. A lock marks a non-negotiable wish: failing it rules the flat out. Striped = the ad doesn't say."
        action={<Badge tone={tone}>Fit {f.score == null ? "–" : pct(f.score)}</Badge>} />
      <CardBody className="space-y-2.5">
        {rows.length === 0 && <p className="text-sm text-muted-foreground">No wishes set.</p>}
        {rows.map((x) => {
          const s = x.satisfaction;
          const veto = f.vetoes.includes(x.criterion);
          return (
            <div key={x.criterion} className="grid grid-cols-[minmax(0,9rem)_1fr_3rem] items-center gap-3 text-sm">
              <div className="flex items-center gap-1.5 truncate capitalize">
                {x.non_negotiable && <Lock className="size-3 shrink-0 text-muted-foreground" />}{x.label}
              </div>
              <div className="relative h-1.5 overflow-hidden rounded-full bg-muted">
                {s == null
                  ? <div className="h-full w-full bg-[repeating-linear-gradient(45deg,var(--border)_0_4px,transparent_4px_8px)]" />
                  : <div className={cn("h-full rounded-full", veto ? "bg-bad" : s >= 1 ? "bg-good" : s > 0 ? "bg-warn" : "bg-bad")} style={{ width: `${Math.max(s * 100, 3)}%` }} />}
              </div>
              <div className="text-right text-xs tabular-nums text-muted-foreground">
                {s == null ? <Tip content="The ad doesn't say: ask the landlord"><span>ask</span></Tip> : pct(s)}
              </div>
            </div>
          );
        })}
      </CardBody>
    </Card>
  );
}

export function ComparablesCard({ r }: { r: Assessment }) {
  const c = r.price.comparables;
  const pts = c.filter((x) => x.latitude != null && x.longitude != null);
  const [hover, setHover] = React.useState<string | null>(null);
  const cs = r.price.comparables_summary;
  if (!c.length) return null;
  const center: [number, number] = pts.length ? [pts.reduce((a, x) => a + x.latitude!, 0) / pts.length, pts.reduce((a, x) => a + x.longitude!, 0) / pts.length] : [39, -98];
  const ref = r.price.reference_rent ?? cs.median ?? 0;
  return (
    <Card>
      <CardHeader title="Similar flats"
        info={<>The {c.length} nearest listings by k-nearest neighbours: closest in floor area, bedrooms and bathrooms, in the same city (or state). Match = 1 / (1 + distance). {cs.cheaper_share != null && `${pct(cs.cheaper_share)} of them ask less than this flat.`}</>}
        action={<Badge>Median {usd(cs.median)}</Badge>} />
      <CardBody className="grid gap-4 lg:grid-cols-2">
        <div className="h-72 overflow-hidden rounded-md border">
          {pts.length > 0 && (
            <MapContainer key={r.listing.cityname + r.listing.state + pts.length} center={center} zoom={11} scrollWheelZoom={false} className="h-full w-full"
              bounds={pts.length > 1 ? pts.map((x) => [x.latitude!, x.longitude!] as [number, number]) : undefined} boundsOptions={{ padding: [24, 24] }}>
              <TileLayer attribution='&copy; OpenStreetMap' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {pts.map((x) => (
                <CircleMarker key={x.id} center={[x.latitude!, x.longitude!]} radius={hover === x.id ? 10 : 7}
                  pathOptions={{ color: "white", weight: 2, fillOpacity: 1, fillColor: hover === x.id ? "#0a0a0a" : "#525252" }}
                  eventHandlers={{ mouseover: () => setHover(x.id), mouseout: () => setHover(null) }}>
                  <MapTip>{usd(x.price)} · {x.bedrooms} bd · {num(x.square_feet)} sq ft</MapTip>
                </CircleMarker>
              ))}
            </MapContainer>
          )}
        </div>
        <div className="max-h-72 overflow-auto rounded-md border">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-muted text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Flat</th>
                <th className="px-2 text-right font-medium">Size</th>
                <th className="px-2 text-right font-medium">Match</th>
                <th className="px-3 text-right font-medium">Rent</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              <tr className="border-t bg-muted/50 font-medium">
                <td className="px-3 py-2">This flat</td>
                <td className="whitespace-nowrap px-2 text-right">{r.listing.bedrooms} bd · {num(r.listing.square_feet)} ft²</td>
                <td className="px-2 text-right text-muted-foreground">–</td>
                <td className="px-3 text-right">{usd(r.listing.price)}</td>
              </tr>
              {c.map((x, i) => (
                <tr key={x.id} onMouseEnter={() => setHover(x.id)} onMouseLeave={() => setHover(null)} className={cn("border-t", hover === x.id && "bg-muted")}>
                  <td className="whitespace-nowrap px-3 py-2"><Tip content={x.title}><span>#{i + 1}</span></Tip></td>
                  <td className="whitespace-nowrap px-2 text-right text-muted-foreground">{x.bedrooms} bd · {num(x.square_feet)} ft²</td>
                  <td className="px-2 text-right text-muted-foreground">{pct(1 / (1 + x.distance))}</td>
                  <td className="whitespace-nowrap px-3 text-right">
                    {usd(x.price)}
                    {ref > 0 && <span className="ml-1.5 text-[11px] text-muted-foreground">{pct((x.price - ref) / ref, true)}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardBody>
    </Card>
  );
}

export function NextStepsCard({ r }: { r: Assessment }) {
  return (
    <Card>
      <CardHeader title="What happens if you…"
        info={<>Consequences for your money, your chances and your search effort. {r.prognosis.uncertainty.join(" ")}</>} />
      <CardBody className="grid gap-3 md:grid-cols-2">
        {r.prognosis.options.map((o) => (
          <div key={o.action} className="rounded-md border p-3">
            <div className="text-sm font-medium">{o.label}</div>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-muted-foreground">
              {o.consequences.map((c) => <li key={c.text}>{c.text}</li>)}
            </ul>
          </div>
        ))}
      </CardBody>
    </Card>
  );
}
