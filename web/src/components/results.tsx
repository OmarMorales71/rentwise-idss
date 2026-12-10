import * as React from "react";
import { AlertCircle, CheckCircle2, CircleHelp, Lock, XCircle } from "lucide-react";
import { CircleMarker, MapContainer, TileLayer, Tooltip as MapTip } from "react-leaflet";
import type { Assessment } from "@/api";
import { Badge, Card, CardBody, CardHeader, InfoTip, Tip } from "@/components/ui";
import { cap, cn, num, pct, usd } from "@/lib";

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

type Tone = "good" | "warn" | "bad" | "unknown";
const TONE_STYLE: Record<Tone, { icon: typeof CheckCircle2; cls: string }> = {
  good: { icon: CheckCircle2, cls: "border-good/40 bg-good/10 text-[color-mix(in_oklch,var(--good)_75%,black)]" },
  warn: { icon: AlertCircle, cls: "border-warn/50 bg-warn/15 text-[color-mix(in_oklch,var(--warn)_60%,black)]" },
  bad: { icon: XCircle, cls: "border-bad/40 bg-bad/10 text-[color-mix(in_oklch,var(--bad)_80%,black)]" },
  unknown: { icon: CircleHelp, cls: "border-border bg-muted text-muted-foreground" },
};

/** Everything that drove the verdict, as coloured chips: price first, then each wish. */
function factors(r: Assessment): { label: string; tone: Tone; lock?: boolean }[] {
  const p = r.price, out: { label: string; tone: Tone; lock?: boolean }[] = [];
  if (p.position) out.push({ label: `Price ${POSITION_LABEL[p.position].toLowerCase()} (${pct(p.gap, true)})`, tone: POS_TONE[p.position] });
  else out.push({ label: "Price: too few similar flats", tone: "unknown" });
  for (const b of [...r.fit.breakdown].sort((x, y) => y.weight - x.weight)) {
    const s = b.satisfaction, name = cap(b.label);
    if (s == null) out.push({ label: `${name}: ask`, tone: "unknown", lock: b.non_negotiable });
    else out.push({ label: s >= 1 ? name : `${name} ${pct(s)}`, tone: s >= 1 ? "good" : r.fit.vetoes.includes(b.criterion) || s === 0 ? "bad" : "warn", lock: b.non_negotiable });
  }
  return out;
}

function Factor({ label, tone, lock }: { label: string; tone: Tone; lock?: boolean }) {
  const { icon: I, cls } = TONE_STYLE[tone];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-sm font-medium", cls)}>
      <I className="size-4 shrink-0" />{label}{lock && <Lock className="size-3 opacity-70" />}
    </span>
  );
}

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
              <div className="mb-2 space-y-1">{r.summary.map((x) => <p key={x}>{x}</p>)}</div>
              <div className="mb-1 font-medium">Rules applied, in order (rule {r.rule} decided):</div>
              <ol className="list-decimal space-y-0.5 pl-4">{r.reasons.map((x) => <li key={x}>{x}</li>)}</ol>
            </InfoTip>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {factors(r).map((f) => <Factor key={f.label} {...f} />)}
          </div>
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
          <div className="absolute top-6 -translate-x-1/2 whitespace-nowrap text-[11px] text-muted-foreground">RentWise estimate {usd(ref)}</div>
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
    <Card className="flex flex-col">
      <CardHeader title="Is the price fair?"
        info={<>RentWise estimate: Ridge regression on 2019 asking rents (floor area, rooms, city, state). The verdict is only given when kNN finds enough similar flats nearby. Based on {p.n_comparables} similar flats in {p.level === "city" ? r.listing.cityname : r.listing.state}.</>}
        action={pos ? <Badge tone={POS_TONE[pos]}>{POSITION_LABEL[pos]} · {pct(p.gap, true)}</Badge> : <Badge tone="warn">Not enough data</Badge>} />
      <CardBody className="flex flex-1 flex-col justify-center pt-1"><PriceGauge r={r} /></CardBody>
    </Card>
  );
}

/** Plain words for one Ridge feature group of this listing. */
function driverText(feature: string, l: Assessment["listing"]) {
  switch (feature) {
    case "State": return `Located in ${l.state}`;
    case "City": return `Located in ${l.cityname}`;
    case "Floor area": return `${num(l.square_feet)} sq ft`;
    case "Bedrooms": return l.bedrooms === 0 ? "Studio" : `${l.bedrooms} bedroom${l.bedrooms === 1 ? "" : "s"}`;
    case "Bathrooms": return `${l.bathrooms} bathroom${l.bathrooms === 1 ? "" : "s"}`;
    default: return feature;
  }
}

export function DriversCard({ r }: { r: Assessment }) {
  const d = r.price.drivers;
  const items = d.items.filter((i) => Math.abs(i.effect_usd) >= 1).sort((a, b) => Math.abs(b.effect_usd) - Math.abs(a.effect_usd));
  // Running total from the average flat to the estimate: every row is one step of a waterfall.
  let run = d.baseline_rent;
  const steps = items.map((i) => { const from = run; run += i.effect_usd; return { ...i, from, to: run }; });
  const hi = Math.max(d.baseline_rent, d.reference_rent, ...steps.map((s) => s.to)) * 1.05;
  const x = (v: number) => `${(v / hi) * 100}%`;
  const grid = "grid grid-cols-[minmax(0,8rem)_1fr_4rem] items-center gap-3 sm:grid-cols-[minmax(0,15.5rem)_1fr_4.5rem]";
  const Bar = ({ from, to, cls }: { from: number; to: number; cls: string }) => (
    <div className="relative h-5">
      <div className={cn("absolute inset-y-0 rounded-sm", cls)} style={{ left: x(Math.min(from, to)), width: `calc(${x(Math.abs(to - from))} + 2px)` }} />
    </div>
  );
  return (
    <Card>
      <CardHeader title="How RentWise estimates the rent"
        info="Model: Ridge regression on the log of the rent, trained on 2019 US asking rents. Because it is linear, each feature changes the rent by a fixed factor, and the steps add up exactly to the estimate." />
      <CardBody className="pt-2">
        <p className="mb-4 max-w-2xl text-sm text-muted-foreground">
          RentWise starts from the average rent of all flats in the dataset. Then it adds or subtracts what each feature of this flat is worth: where it is, how big it is and how many rooms it has. The last bar is the RentWise estimate.
        </p>
        <div className="space-y-1.5 text-sm">
          <div className={grid}>
            <span className="text-muted-foreground">Average flat in the entire dataset</span>
            <Bar from={0} to={d.baseline_rent} cls="bg-muted-foreground/30" />
            <span className="text-right tabular-nums">{usd(d.baseline_rent)}</span>
          </div>
          {steps.map((s) => {
            const up = s.effect_usd > 0;
            return (
              <div key={s.feature} className={grid}>
                <span>{driverText(s.feature, r.listing)}</span>
                <Bar from={s.from} to={s.to} cls={up ? "bg-bad/70" : "bg-good/80"} />
                <span className={cn("text-right tabular-nums", up ? "text-bad" : "text-good")}>{up ? "+" : "−"}{usd(Math.abs(s.effect_usd))}</span>
              </div>
            );
          })}
          <div className={cn(grid, "border-t pt-2")}>
            <span className="font-medium">RentWise estimate</span>
            <Bar from={0} to={d.reference_rent} cls="bg-foreground/80" />
            <span className="text-right font-semibold tabular-nums">{usd(d.reference_rent)}</span>
          </div>
        </div>
        <div className="mt-3 flex gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-bad/70" />makes it more expensive</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-good/80" />makes it cheaper</span>
        </div>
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
            <div key={x.criterion} className="grid grid-cols-[minmax(0,12rem)_1fr_3rem] items-center gap-3 text-sm">
              <div className="flex items-center gap-1.5 truncate first-letter:uppercase">
                {x.non_negotiable && <Lock className="size-3 shrink-0 text-muted-foreground" />}{cap(x.label)}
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
                <th className="hidden px-2 text-right font-medium sm:table-cell">Match</th>
                <th className="px-3 text-right font-medium">Rent</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              <tr className="border-t bg-muted/50 font-medium">
                <td className="whitespace-nowrap px-3 py-2">This flat</td>
                <td className="whitespace-nowrap px-2 text-right">{r.listing.bedrooms} bd · {num(r.listing.square_feet)} ft²</td>
                <td className="hidden px-2 text-right text-muted-foreground sm:table-cell">–</td>
                <td className="px-3 text-right">{usd(r.listing.price)}</td>
              </tr>
              {c.map((x, i) => (
                <tr key={x.id} onMouseEnter={() => setHover(x.id)} onMouseLeave={() => setHover(null)} className={cn("border-t", hover === x.id && "bg-muted")}>
                  <td className="whitespace-nowrap px-3 py-2"><Tip content={x.title}><span>#{i + 1}</span></Tip></td>
                  <td className="whitespace-nowrap px-2 text-right text-muted-foreground">{x.bedrooms} bd · {num(x.square_feet)} ft²</td>
                  <td className="hidden px-2 text-right text-muted-foreground sm:table-cell">{pct(1 / (1 + x.distance))}</td>
                  <td className="whitespace-nowrap px-3 text-right">
                    {usd(x.price)}
                    {ref > 0 && <span className="ml-1.5 hidden text-[11px] text-muted-foreground sm:inline">{pct((x.price - ref) / ref, true)}</span>}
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

