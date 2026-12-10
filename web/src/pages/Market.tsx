import * as React from "react";
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from "recharts";
import { api, type Market } from "@/api";
import { useApp } from "@/store";
import { Button, Card, CardBody, CardHeader, Field, Segmented, Skeleton, Stat } from "@/components/ui";
import { LocationFields } from "@/components/forms";
import { num, pct, usd } from "@/lib";

const BEDS = [{ value: "all", label: "All" }, { value: "0", label: "Studio" }, { value: "1", label: "1" }, { value: "2", label: "2" }, { value: "3", label: "3" }, { value: "4", label: "4+" }];
const BED_COLORS = ["#d4d4d4", "#a3a3a3", "#737373", "#404040", "#0a0a0a", "#0a0a0a"];

export function MarketPage() {
  const { meta, listing, prefs, setOnboarding } = useApp();
  const [loc, setLoc] = React.useState({ state: listing.state || "TX", city: listing.state ? listing.cityname : "Houston" });
  const [beds, setBeds] = React.useState("all");
  const [m, setM] = React.useState<Market | null>(null);
  const [err, setErr] = React.useState<string | null>(null);

  React.useEffect(() => {
    const t = setTimeout(() => {
      api.market(loc.state, loc.city || undefined, beds === "all" ? undefined : +beds)
        .then((x) => { setM(x); setErr(null); }).catch((e) => setErr(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [loc.state, loc.city, beds]);

  const hist = m ? m.histogram.counts.map((c, i) => ({ x: Math.round((m.histogram.edges[i] + m.histogram.edges[i + 1]) / 2), n: c })) : [];
  const where = m ? (m.scope === "city" ? `${m.city}, ${m.state}` : `the state of ${m.state}`) : "";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Market</h1>
          <p className="text-sm text-muted-foreground">2019 asking rents in {where || "…"}</p>
        </div>
        <div className="grid w-full gap-3 sm:w-auto sm:grid-cols-[320px_300px]">
          <LocationFields meta={meta} state={loc.state} city={loc.city} onChange={(state, city) => setLoc({ state, city })} />
          <Field label="Bedrooms"><Segmented value={beds} onChange={setBeds} options={BEDS} /></Field>
        </div>
      </div>
      {prefs.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm">
          <span>Seen enough? Tell RentWise what you need and check a listing.</span>
          <Button size="sm" onClick={() => setOnboarding(1)}>Set my wishes</Button>
        </div>
      )}
      {err && <p className="text-sm text-bad">{err}</p>}
      {!m ? <Skeleton className="h-96" /> : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Listings" value={num(m.n)} sub={m.scope === "city" ? undefined : "whole state"} />
            <Stat label="Median asking rent" value={usd(m.median_price)} sub={`${usd(m.p25)} – ${usd(m.p75)}`} info="Middle half of listings (25th–75th percentile)." />
            <Stat label="Median $/sq ft" value={usd(m.median_ppsf, 2)} />
            <Stat label="Pets allowed" value={pct(m.pets.dogs)} sub={`dogs · cats ${pct(m.pets.cats)}`} />
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            <Card>
              <CardHeader title="Asking rents" />
              <CardBody className="h-72">
                <ResponsiveContainer>
                  <BarChart data={hist} barCategoryGap={1}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="x" tickFormatter={(v) => usd(v)} fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis fontSize={11} tickLine={false} axisLine={false} width={36} />
                    <Tooltip formatter={(v) => [String(v), "listings"]} labelFormatter={(v) => `around ${usd(Number(v))}`} cursor={{ fill: "var(--muted)" }} />
                    <Bar dataKey="n" fill="var(--chart)" fillOpacity={0.8} radius={[2, 2, 0, 0]} />
                    {m.median_price && <ReferenceLine x={hist.reduce((b, h) => (Math.abs(h.x - m.median_price!) < Math.abs(b - m.median_price!) ? h.x : b), hist[0]?.x ?? 0)} stroke="var(--foreground)" strokeDasharray="4 4" label={{ value: "median", fontSize: 11, position: "top" }} />}
                  </BarChart>
                </ResponsiveContainer>
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="Rent vs floor area" info="One dot per listing, darker = more bedrooms." />
              <CardBody className="h-72">
                <ResponsiveContainer>
                  <ScatterChart margin={{ right: 8 }}>
                    <CartesianGrid stroke="var(--border)" />
                    <XAxis type="number" dataKey="square_feet" name="Floor area" unit=" sq ft" fontSize={11} tickLine={false} axisLine={false} domain={["auto", "auto"]} />
                    <YAxis type="number" dataKey="price" name="Rent" tickFormatter={(v) => usd(v)} fontSize={11} tickLine={false} axisLine={false} width={64} domain={["auto", "auto"]} />
                    <ZAxis range={[28, 28]} />
                    <Tooltip cursor={{ strokeDasharray: "3 3" }} formatter={(v, n) => (n === "Rent" ? usd(Number(v)) : num(Number(v)))} />
                    {[0, 1, 2, 3, 4].map((b) => (
                      <Scatter key={b} data={m.scatter.filter((p) => Math.min(p.bedrooms, 4) === b)} fill={BED_COLORS[b]} fillOpacity={0.55} />
                    ))}
                    {listing.state === m.state && <Scatter data={[{ square_feet: listing.square_feet, price: listing.price }]} fill="var(--foreground)" shape="star" />}
                  </ScatterChart>
                </ResponsiveContainer>
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="By bedrooms" />
              <CardBody>
                <table className="w-full text-sm">
                  <thead className="text-xs text-muted-foreground"><tr><th className="py-1.5 text-left font-medium">Bedrooms</th><th className="text-right font-medium">Listings</th><th className="text-right font-medium">Median rent</th><th className="text-right font-medium">Median size</th><th className="text-right font-medium">$/sq ft</th></tr></thead>
                  <tbody>
                    {m.by_bedrooms.map((b) => (
                      <tr key={b.bedrooms} className="border-t">
                        <td className="py-2"><span className="mr-2 inline-block size-2 rounded-full" style={{ background: BED_COLORS[Math.min(b.bedrooms, 4)] }} />{b.bedrooms === 0 ? "Studio" : b.bedrooms >= 5 ? "5+" : b.bedrooms}</td>
                        <td className="text-right tabular-nums">{num(b.n)}</td>
                        <td className="text-right font-medium tabular-nums">{usd(b.median_price)}</td>
                        <td className="text-right tabular-nums">{num(Math.round(b.median_sqft))}</td>
                        <td className="text-right tabular-nums">{usd(b.median_ppsf, 2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="Amenities" info="Share of ads with an amenity list that mention it." />
              <CardBody className="space-y-2">
                {m.amenity_share.map((a) => (
                  <div key={a.criterion} className="grid grid-cols-[8rem_1fr_2.5rem] items-center gap-3 text-sm">
                    <span className="truncate first-letter:uppercase">{a.label}</span>
                    <div className="h-2 rounded-full bg-muted"><div className="h-full rounded-full bg-foreground/70" style={{ width: `${a.share * 100}%` }} /></div>
                    <span className="text-right text-xs tabular-nums text-muted-foreground">{pct(a.share)}</span>
                  </div>
                ))}
              </CardBody>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
