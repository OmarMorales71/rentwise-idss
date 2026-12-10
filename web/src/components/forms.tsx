import * as React from "react";
import { Lock, Plus, X } from "lucide-react";
import type { Listing, Meta, Preference } from "@/api";
import { Field, Input, NativeSelect, Segmented, Slider, Switch, Tip } from "@/components/ui";
import { cap, cn } from "@/lib";

const petValue = (v: boolean | null) => (v === true ? "yes" : v === false ? "no" : "unknown");
const petParse = (v: string) => (v === "yes" ? true : v === "no" ? false : null);
const PET_OPTS = [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }, { value: "unknown", label: "Unknown" }];

/** Text input with a styled suggestion list of the cities in the data. */
function CityInput({ value, cities, placeholder, onChange }: { value: string; cities: { city: string; n: number }[]; placeholder: string; onChange: (c: string) => void }) {
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(0);
  const q = value.trim().toLowerCase();
  const exact = cities.some((c) => c.city.toLowerCase() === q);
  const list = (exact ? cities : cities.filter((c) => c.city.toLowerCase().includes(q))).slice(0, 8);
  const pick = (c: string) => { onChange(c); setOpen(false); };
  return (
    <div className="relative">
      <Input value={value} placeholder={placeholder} onFocus={() => { setOpen(true); setActive(0); }} onBlur={() => setOpen(false)}
        onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(0); }}
        onKeyDown={(e) => {
          if (!open || !list.length) return;
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, list.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
          else if (e.key === "Enter") { e.preventDefault(); pick(list[active].city); }
          else if (e.key === "Escape") setOpen(false);
        }} />
      {open && list.length > 0 && (
        <ul className="absolute inset-x-0 top-full z-50 mt-1 max-h-64 overflow-auto rounded-md border bg-card p-1 shadow-md">
          {list.map((c, i) => (
            <li key={c.city}>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); pick(c.city); }} onMouseEnter={() => setActive(i)}
                className={cn("flex w-full cursor-pointer items-center justify-between gap-3 rounded px-2 py-1.5 text-left text-sm", i === active && "bg-muted")}>
                <span className="truncate">{c.city}</span><span className="shrink-0 text-xs text-muted-foreground">{c.n}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function LocationFields({ meta, state, city, onChange, anyCity }: { meta: Meta | null; state: string; city: string; onChange: (state: string, city: string) => void; anyCity?: boolean }) {
  const states = meta ? Object.keys(meta.states).sort() : state ? [state] : [];
  const cities = meta?.states[state] ?? [];
  return (
    <div className="grid grid-cols-[88px_1fr] gap-3">
      <Field label="State">
        <NativeSelect value={state} onChange={(e) => onChange(e.target.value, anyCity ? "" : meta?.states[e.target.value]?.[0]?.city ?? "")}>
          {!state && <option value="" disabled>–</option>}
          {states.map((s) => <option key={s}>{s}</option>)}
        </NativeSelect>
      </Field>
      <Field label="City" hint={!city || cities.find((c) => c.city === city) ? undefined : "Not in the data: state used"}>
        <CityInput value={city} cities={cities} placeholder={anyCity ? "Any city" : ""} onChange={(c) => onChange(state, c)} />
      </Field>
    </div>
  );
}

export function ListingForm({ meta, value, onChange, compact }: { meta: Meta | null; value: Listing; onChange: (l: Listing) => void; compact?: boolean }) {
  const set = (p: Partial<Listing>) => onChange({ ...value, ...p });
  const amen = new Set(value.amenities ?? []);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Rent ($/month)"><Input type="number" min={1} value={value.price || ""} onChange={(e) => set({ price: +e.target.value })} /></Field>
        <Field label="Floor area (sq ft)"><Input type="number" min={1} value={value.square_feet || ""} onChange={(e) => set({ square_feet: +e.target.value })} /></Field>
        <Field label="Bedrooms"><Input type="number" min={0} value={value.bedrooms} onChange={(e) => set({ bedrooms: +e.target.value })} /></Field>
        <Field label="Bathrooms"><Input type="number" min={0} step={0.5} value={value.bathrooms} onChange={(e) => set({ bathrooms: +e.target.value })} /></Field>
      </div>
      <LocationFields meta={meta} state={value.state} city={value.cityname} onChange={(state, cityname) => set({ state, cityname })} />
      {!compact && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Cats"><Segmented value={petValue(value.cats_allowed)} onChange={(v) => set({ cats_allowed: petParse(v) })} options={PET_OPTS} /></Field>
            <Field label="Dogs"><Segmented value={petValue(value.dogs_allowed)} onChange={(v) => set({ dogs_allowed: petParse(v) })} options={PET_OPTS} /></Field>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Amenities</span>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                Listed in ad
                <Switch checked={value.amenities !== null} onCheckedChange={(c) => set({ amenities: c ? [] : null })} />
              </label>
            </div>
            {value.amenities === null ? (
              <p className="text-xs text-muted-foreground">Not listed: amenity wishes become “ask”.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {(meta?.amenities ?? []).map((a) => (
                  <button key={a.criterion} type="button"
                    onClick={() => { const s = new Set(amen); s.has(a.criterion) ? s.delete(a.criterion) : s.add(a.criterion); set({ amenities: [...s] }); }}
                    className={cn("rounded-md border px-2 py-0.5 text-xs first-letter:uppercase transition cursor-pointer", amen.has(a.criterion) ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-muted")}>
                    {a.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

const IMPORTANCE = (w: number) => (w >= 1 ? "Must have" : w >= 0.7 ? "Very important" : w >= 0.4 ? "Important" : w > 0 ? "Nice to have" : "Ignore");
const STEP: Record<string, number> = { budget: 50, square_feet: 25, bedrooms: 1, bathrooms: 0.5 };
const UNIT: Record<string, string> = { budget: "max $/mo", square_feet: "min sq ft", bedrooms: "min", bathrooms: "min" };

function WeightRow({ label, weight, onWeight, children, onRemove }: { label: string; weight: number; onWeight: (w: number) => void; children?: React.ReactNode; onRemove?: () => void }) {
  return (
    <div className={cn("py-3 transition", weight === 0 && "opacity-50")}>
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium">{cap(label)}</span>
        {weight >= 1 && <Tip content="Must have: failing it means Skip."><Lock className="size-3.5 text-muted-foreground" /></Tip>}
        <span className="ml-auto text-xs text-muted-foreground">{IMPORTANCE(weight)}</span>
        {onRemove && <button onClick={onRemove} className="text-muted-foreground hover:text-foreground cursor-pointer"><X className="size-3.5" /></button>}
      </div>
      <div className="mt-2 flex items-center gap-4">
        {children}
        <Slider value={[weight]} min={0} max={1} step={0.1} onValueChange={([w]) => onWeight(w)} />
      </div>
    </div>
  );
}

export function PreferencesForm({ meta, value, onChange, listing }: { meta: Meta | null; value: Preference[]; onChange: (p: Preference[]) => void; listing: Listing }) {
  const byC = new Map(value.map((p) => [p.criterion, p]));
  const upsert = (p: Preference) => onChange([...value.filter((x) => x.criterion !== p.criterion), p]);
  const remove = (c: string) => onChange(value.filter((x) => x.criterion !== c));
  const defaults: Record<string, number> = { budget: listing.price || 1500, square_feet: listing.square_feet || 700, bedrooms: listing.bedrooms || 1, bathrooms: listing.bathrooms || 1 };
  const loc = byC.get("location");
  const [locState, locCity] = (() => { const pl = loc?.place ?? ""; const i = pl.lastIndexOf(","); return i < 0 ? [pl, ""] : [pl.slice(i + 1).trim(), pl.slice(0, i).trim()]; })();
  const setLoc = (state: string, city: string, weight = loc?.weight || 0.7) =>
    state ? upsert({ criterion: "location", target: null, weight, place: city ? `${city}, ${state}` : state }) : remove("location");
  const extras = [...(meta?.amenities ?? []), ...(meta?.pets ?? [])];
  const chosen = extras.filter((c) => byC.has(c.criterion));

  return (
    <div className="divide-y">
      <WeightRow label="Location" weight={loc?.weight ?? 0}
        onWeight={(weight) => (weight === 0 ? remove("location") : setLoc(locState || listing.state || "CA", locCity, weight))}>
        <div className="w-full max-w-64 shrink-0 [&_label]:hidden"><LocationFields anyCity meta={meta} state={locState} city={locCity} onChange={(s, c) => setLoc(s, c)} /></div>
      </WeightRow>
      {(meta?.numeric_criteria ?? []).map(({ criterion, label }) => {
        const p = byC.get(criterion);
        const target = p?.target ?? defaults[criterion];
        const w = p?.weight ?? 0;
        return (
          <WeightRow key={criterion} label={label} weight={w}
            onWeight={(weight) => (weight === 0 ? remove(criterion) : upsert({ criterion, target, weight }))}>
            <div className="relative w-36 shrink-0">
              <Input type="number" step={STEP[criterion]} value={target} className="h-8 pr-16 text-sm"
                onChange={(e) => upsert({ criterion, target: +e.target.value, weight: w || 0.5 })} />
              <span className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-[11px] text-muted-foreground">{UNIT[criterion]}</span>
            </div>
          </WeightRow>
        );
      })}
      {chosen.map(({ criterion, label }) => (
        <WeightRow key={criterion} label={label} weight={byC.get(criterion)!.weight}
          onWeight={(weight) => upsert({ criterion, target: null, weight })} onRemove={() => remove(criterion)} />
      ))}
      <div className="pt-3">
        <label className="relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border bg-card px-3 text-xs font-medium hover:bg-muted">
          <Plus className="size-3.5" />Add a wish
          <select value="" aria-label="Add a wish" className="absolute inset-0 cursor-pointer opacity-0"
            onChange={(e) => { if (e.target.value) upsert({ criterion: e.target.value, target: null, weight: 0.5 }); }}>
            <option value="" disabled>Add a wish…</option>
            {extras.filter((c) => !byC.has(c.criterion)).map((c) => <option key={c.criterion} value={c.criterion}>{cap(c.label)}</option>)}
          </select>
        </label>
      </div>
    </div>
  );
}
