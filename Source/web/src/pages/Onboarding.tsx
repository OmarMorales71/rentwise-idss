import * as React from "react";
import { ArrowLeft, ArrowRight, BarChart3, Check, ListChecks, Lock } from "lucide-react";
import { useApp } from "@/store";
import { Button, Card, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui";
import { PreferencesForm } from "@/components/forms";
import { cap, cn, usd } from "@/lib";
import type { Meta, Preference } from "@/api";

const PROFILE_NAMES: Record<string, string> = {
  UC1: "Couple, 2 bedrooms",
  UC2: "Dog owner",
  UC3: "High budget",
  UC4: "Strict budget",
  UC5: "Large family",
};

const STEPS = ["Start", "Your wishes", "Review"];

export function wishText(p: Preference, meta: Meta | null) { return cap(wishRaw(p, meta)); }
function wishRaw(p: Preference, meta: Meta | null) {
  if (p.criterion === "location") return `In ${p.place}`;
  const label = [...(meta?.numeric_criteria ?? []), ...(meta?.amenities ?? []), ...(meta?.pets ?? [])].find((c) => c.criterion === p.criterion)?.label ?? p.criterion;
  if (p.target == null) return label;
  if (p.criterion === "budget") return `Budget up to ${usd(p.target)}`;
  if (p.criterion === "square_feet") return `At least ${p.target} sq ft`;
  const unit = label.toLowerCase();
  return `At least ${p.target} ${p.target === 1 ? unit.replace(/s$/, "") : unit}`;
}
export const importance = (w: number) => (w >= 1 ? "Must have" : w >= 0.7 ? "Very important" : w >= 0.4 ? "Important" : "Nice to have");

export function Onboarding({ startAt = 0, onDone }: { startAt?: number; onDone: (tab: "assess" | "market") => void }) {
  const { meta, prefs, setPrefs, listing, useCases } = useApp();
  const [step, setStep] = React.useState(startAt);
  // Start the wishes page with sensible defaults instead of everything on "Ignore".
  React.useEffect(() => {
    if (step === 1 && prefs.length === 0) setPrefs([
      { criterion: "budget", target: 1500, weight: 0.7 },
      { criterion: "square_feet", target: 700, weight: 0.5 },
      { criterion: "bedrooms", target: 1, weight: 0.5 },
      { criterion: "bathrooms", target: 1, weight: 0.3 },
    ]);
  }, [step]);
  const sorted = [...prefs].sort((a, b) => b.weight - a.weight);

  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col px-4 py-10">
      <div className="mb-8 flex items-center justify-between">
        <div className="font-semibold tracking-tight">RentWise</div>
        <ol className="flex items-center gap-2 text-xs">
          {STEPS.map((s, i) => (
            <li key={s} className="flex items-center gap-2">
              <span className={cn("grid size-5 place-items-center rounded-full border text-[11px]", i < step && "border-primary bg-primary text-primary-foreground", i === step && "border-foreground text-foreground", i > step && "text-muted-foreground")}>
                {i < step ? <Check className="size-3" /> : i + 1}
              </span>
              <span className={cn("hidden sm:inline", i === step ? "text-foreground" : "text-muted-foreground")}>{s}</span>
              {i < STEPS.length - 1 && <span className="h-px w-4 bg-border" />}
            </li>
          ))}
        </ol>
      </div>

      {step === 0 && (
        <div className="flex flex-1 flex-col justify-center">
          <h1 className="text-3xl font-semibold tracking-tight">Is this flat worth it?</h1>
          <div className="mt-8 grid gap-3">
            <button type="button" onClick={() => setStep(1)}
              className="flex cursor-pointer items-center gap-4 rounded-lg border-2 border-foreground p-4 text-left transition hover:bg-muted">
              <ListChecks className="size-6 shrink-0" />
              <span><span className="block font-medium">Set my wishes</span><span className="block text-sm text-muted-foreground">Location, budget, sq ft, bedrooms, bathrooms</span></span>
            </button>
            <button type="button" onClick={() => onDone("market")}
              className="flex cursor-pointer items-center gap-4 rounded-lg border p-4 text-left transition hover:bg-muted">
              <BarChart3 className="size-6 shrink-0" />
              <span><span className="block font-medium">Explore the market first</span><span className="block text-sm text-muted-foreground">Typical rents by city</span></span>
            </button>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">What do you need?</h1>
          <div className="mt-4"><PreferencesForm meta={meta} value={prefs} onChange={setPrefs} listing={listing} /></div>
          {useCases.length > 0 && (
            <Select value="" onValueChange={(id) => { const uc = useCases.find((u) => u.id === id); if (uc) setPrefs(uc.steps[0].preferences); }}>
              <SelectTrigger className="mt-6 h-8 w-64 text-xs"><SelectValue placeholder="Or fill in from a demo profile…" /></SelectTrigger>
              <SelectContent>{useCases.map((u, i) => <SelectItem key={u.id} value={u.id}>Demo profile · {PROFILE_NAMES[u.id] ?? i + 1}</SelectItem>)}</SelectContent>
            </Select>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">Your wishes</h1>
          <Card className="mt-6">
            <ul className="divide-y">
              {sorted.length === 0 && <li className="px-5 py-4 text-sm text-muted-foreground">No wishes yet.</li>}
              {sorted.map((p) => (
                <li key={p.criterion} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
                  <span className="flex items-center gap-1.5 first-letter:uppercase">{p.weight >= 1 && <Lock className="size-3.5 text-muted-foreground" />}{wishText(p, meta)}</span>
                  <span className="whitespace-nowrap text-xs text-muted-foreground">{importance(p.weight)}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      {step > 0 && (
        <div className="mt-8 flex justify-between">
          <Button variant="ghost" onClick={() => setStep(step - 1)}><ArrowLeft />Back</Button>
          {step < STEPS.length - 1
            ? <Button onClick={() => setStep(step + 1)} disabled={prefs.length === 0}>Continue<ArrowRight /></Button>
            : <Button onClick={() => onDone("assess")}>Check a listing<ArrowRight /></Button>}
        </div>
      )}
    </div>
  );
}
