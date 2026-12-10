/* Small shadcn/ui-style primitives (Radix + Tailwind + cva). */
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slider as SliderP, Switch as SwitchP, Tabs as TabsP, Tooltip as TooltipP } from "radix-ui";
import { Info } from "lucide-react";
import { cn } from "@/lib";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-ring/50 [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        outline: "border bg-card hover:bg-muted",
        ghost: "hover:bg-muted",
        soft: "bg-muted text-foreground hover:bg-muted/70",
      },
      size: { default: "h-9 px-4", sm: "h-8 px-3 text-xs", lg: "h-11 px-6 text-base", icon: "size-8" },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);
export function Button({ className, variant, size, ...p }: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...p} />;
}

export function Card({ className, ...p }: React.ComponentProps<"div">) {
  return <div className={cn("rounded-lg border bg-card", className)} {...p} />;
}
export function CardHeader({ title, description, info, action, className }: { title: React.ReactNode; description?: React.ReactNode; info?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-4 px-5 pt-4", className)}>
      <div className="min-w-0">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold">{title}{info && <InfoTip>{info}</InfoTip>}</h3>
        {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}
export function CardBody({ className, ...p }: React.ComponentProps<"div">) {
  return <div className={cn("p-5", className)} {...p} />;
}

const badgeVariants = cva("inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium", {
  variants: {
    tone: {
      neutral: "text-muted-foreground",
      good: "before:size-1.5 before:rounded-full before:bg-good",
      warn: "before:size-1.5 before:rounded-full before:bg-warn",
      bad: "before:size-1.5 before:rounded-full before:bg-bad",
      primary: "",
    },
  },
  defaultVariants: { tone: "neutral" },
});
export function Badge({ className, tone, ...p }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...p} />;
}

export function Input({ className, ...p }: React.ComponentProps<"input">) {
  return (
    <input
      className={cn("h-9 w-full rounded-md border border-input bg-card px-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:border-ring", className)}
      {...p}
    />
  );
}
export function NativeSelect({ className, ...p }: React.ComponentProps<"select">) {
  return (
    <select
      className={cn("h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40", className)}
      {...p}
    />
  );
}
export function Label({ className, ...p }: React.ComponentProps<"label">) {
  return <label className={cn("text-xs font-medium text-muted-foreground", className)} {...p} />;
}
export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Slider({ className, ...p }: React.ComponentProps<typeof SliderP.Root>) {
  return (
    <SliderP.Root className={cn("relative flex h-5 w-full touch-none select-none items-center", className)} {...p}>
      <SliderP.Track className="relative h-1.5 grow overflow-hidden rounded-full bg-muted">
        <SliderP.Range className="absolute h-full bg-primary" />
      </SliderP.Track>
      <SliderP.Thumb className="block size-4 rounded-full border-2 border-primary bg-card shadow transition focus-visible:ring-4 focus-visible:ring-ring/30 outline-none" />
    </SliderP.Root>
  );
}

export function Switch({ className, ...p }: React.ComponentProps<typeof SwitchP.Root>) {
  return (
    <SwitchP.Root className={cn("peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full bg-input transition data-[state=checked]:bg-primary", className)} {...p}>
      <SwitchP.Thumb className="block size-4 translate-x-0.5 rounded-full bg-white shadow transition data-[state=checked]:translate-x-[18px]" />
    </SwitchP.Root>
  );
}

export const Tabs = TabsP.Root;
export function TabsList({ className, ...p }: React.ComponentProps<typeof TabsP.List>) {
  return <TabsP.List className={cn("inline-flex h-9 items-center rounded-lg bg-muted p-1", className)} {...p} />;
}
export function TabsTrigger({ className, ...p }: React.ComponentProps<typeof TabsP.Trigger>) {
  return <TabsP.Trigger className={cn("inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-muted-foreground transition data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs cursor-pointer [&_svg]:size-4", className)} {...p} />;
}
export const TabsContent = TabsP.Content;

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div className="flex w-full rounded-md border bg-muted p-0.5">
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)}
          className={cn("flex-auto whitespace-nowrap rounded px-2 py-1 text-xs font-medium transition cursor-pointer", value === o.value ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Tip({ content, children }: { content: React.ReactNode; children: React.ReactNode }) {
  return (
    <TooltipP.Provider delayDuration={150}>
      <TooltipP.Root>
        <TooltipP.Trigger asChild>{children}</TooltipP.Trigger>
        <TooltipP.Portal>
          <TooltipP.Content sideOffset={6} className="z-[2000] max-w-xs rounded-md bg-foreground px-2.5 py-1.5 text-xs leading-relaxed text-background animate-in fade-in-0">
            {content}
          </TooltipP.Content>
        </TooltipP.Portal>
      </TooltipP.Root>
    </TooltipP.Provider>
  );
}

/** Small "i" icon that shows a short explanation on hover. */
export function InfoTip({ children }: { children: React.ReactNode }) {
  return (
    <Tip content={children}>
      <button type="button" aria-label="More info" className="inline-grid cursor-help text-muted-foreground hover:text-foreground"><Info className="size-3.5" /></button>
    </Tip>
  );
}

export function Stat({ label, value, sub, tone, info }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: "good" | "warn" | "bad"; info?: React.ReactNode }) {
  return (
    <div className="rounded-lg border bg-card px-4 py-3">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">{label}{info && <InfoTip>{info}</InfoTip>}</div>
      <div className="mt-1 flex items-center gap-2 text-2xl font-semibold tracking-tight tabular-nums">
        {tone && <span className={cn("size-2 rounded-full", tone === "good" && "bg-good", tone === "warn" && "bg-warn", tone === "bad" && "bg-bad")} />}{value}</div>
      {sub && <div className="mt-0.5 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-muted", className)} />;
}
