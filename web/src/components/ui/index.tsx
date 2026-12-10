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
    <ToggleGroup type="single" value={value} onValueChange={(v) => v && onChange(v as T)} className="flex w-full overflow-hidden rounded-md border">
      {options.map((o) => <ToggleGroupItem key={o.value} value={o.value}>{o.label}</ToggleGroupItem>)}
    </ToggleGroup>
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

/* ---- shadcn/ui: Select, Popover, Command (combobox), Checkbox, Textarea, Toggle ---- */
import { Checkbox as CheckboxP, Popover as PopoverP, Select as SelectP, Toggle as ToggleP, ToggleGroup as ToggleGroupP } from "radix-ui";
import { Command as CommandP } from "cmdk";
import { Check as CheckIcon, ChevronDown, ChevronsUpDown, Search } from "lucide-react";

export const Select = SelectP.Root;
export const SelectValue = SelectP.Value;
export function SelectTrigger({ className, children, ...p }: React.ComponentProps<typeof SelectP.Trigger>) {
  return (
    <SelectP.Trigger className={cn("flex h-9 w-full cursor-pointer items-center justify-between gap-2 whitespace-nowrap rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40 data-[placeholder]:text-muted-foreground [&>span]:truncate", className)} {...p}>
      {children}<SelectP.Icon asChild><ChevronDown className="size-4 shrink-0 opacity-50" /></SelectP.Icon>
    </SelectP.Trigger>
  );
}
export function SelectContent({ className, children, ...p }: React.ComponentProps<typeof SelectP.Content>) {
  return (
    <SelectP.Portal>
      <SelectP.Content position="popper" sideOffset={4} className={cn("relative z-[2000] max-h-72 min-w-[8rem] overflow-hidden rounded-md border bg-card shadow-md data-[state=open]:animate-in data-[state=open]:fade-in-0", "w-[var(--radix-select-trigger-width)]", className)} {...p}>
        <SelectP.Viewport className="p-1">{children}</SelectP.Viewport>
      </SelectP.Content>
    </SelectP.Portal>
  );
}
export function SelectItem({ className, children, ...p }: React.ComponentProps<typeof SelectP.Item>) {
  return (
    <SelectP.Item className={cn("relative flex w-full cursor-pointer select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none data-[highlighted]:bg-muted", className)} {...p}>
      <SelectP.ItemText>{children}</SelectP.ItemText>
      <span className="absolute right-2 flex size-3.5 items-center justify-center"><SelectP.ItemIndicator><CheckIcon className="size-4" /></SelectP.ItemIndicator></span>
    </SelectP.Item>
  );
}

export const Popover = PopoverP.Root;
export const PopoverTrigger = PopoverP.Trigger;
export function PopoverContent({ className, ...p }: React.ComponentProps<typeof PopoverP.Content>) {
  return (
    <PopoverP.Portal>
      <PopoverP.Content align="start" sideOffset={4} className={cn("z-[2000] rounded-md border bg-card p-0 shadow-md outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0", className)} {...p} />
    </PopoverP.Portal>
  );
}

/** shadcn/ui Combobox: Popover + Command with search. */
export function Combobox({ value, onChange, options, placeholder, searchPlaceholder = "Search…", empty = "Nothing found.", className, trigger, allowCustom }: {
  value: string; onChange: (v: string) => void; options: { value: string; label: string; hint?: string }[];
  placeholder?: string; searchPlaceholder?: string; empty?: string; className?: string; trigger?: React.ReactNode; allowCustom?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState("");
  const current = options.find((o) => o.value === value);
  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) setQ(""); }}>
      <PopoverTrigger asChild>
        {trigger ?? (
          <button type="button" role="combobox" aria-expanded={open}
            className={cn("flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40", !value && "text-muted-foreground", className)}>
            <span className="truncate">{current?.label ?? (value || placeholder)}</span><ChevronsUpDown className="size-4 shrink-0 opacity-50" />
          </button>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-[max(var(--radix-popover-trigger-width),14rem)]">
        <CommandP className="flex flex-col" filter={(v, s) => (v.toLowerCase().includes(s.trim().toLowerCase()) ? 1 : 0)}>
          <div className="flex items-center gap-2 border-b px-3">
            <Search className="size-4 shrink-0 opacity-50" />
            <CommandP.Input value={q} onValueChange={setQ} placeholder={searchPlaceholder} className="h-9 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
          </div>
          <CommandP.List className="max-h-64 overflow-y-auto p-1">
            <CommandP.Empty className="py-4 text-center text-sm text-muted-foreground">
              {allowCustom && q.trim() ? <button type="button" className="cursor-pointer underline" onClick={() => { onChange(q.trim()); setOpen(false); setQ(""); }}>Use “{q.trim()}”</button> : empty}
            </CommandP.Empty>
            {options.map((o) => (
              <CommandP.Item key={o.value} value={`${o.label} ${o.value}`} onSelect={() => { onChange(o.value); setOpen(false); setQ(""); }}
                className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none data-[selected=true]:bg-muted">
                <CheckIcon className={cn("size-4", o.value === value ? "opacity-100" : "opacity-0")} />
                <span className="flex-1 truncate">{o.label}</span>{o.hint && <span className="text-xs text-muted-foreground">{o.hint}</span>}
              </CommandP.Item>
            ))}
          </CommandP.List>
        </CommandP>
      </PopoverContent>
    </Popover>
  );
}

export function Checkbox({ className, ...p }: React.ComponentProps<typeof CheckboxP.Root>) {
  return (
    <CheckboxP.Root className={cn("peer grid size-4 shrink-0 cursor-pointer place-items-center rounded-[4px] border border-input outline-none focus-visible:ring-2 focus-visible:ring-ring/40 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground", className)} {...p}>
      <CheckboxP.Indicator><CheckIcon className="size-3.5" /></CheckboxP.Indicator>
    </CheckboxP.Root>
  );
}

export function Textarea({ className, ...p }: React.ComponentProps<"textarea">) {
  return <textarea className={cn("flex min-h-16 w-full rounded-md border border-input bg-card px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40", className)} {...p} />;
}

const toggleBase = "inline-flex cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-md text-sm font-medium outline-none transition hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground";
export function Toggle({ className, ...p }: React.ComponentProps<typeof ToggleP.Root>) {
  return <ToggleP.Root className={cn(toggleBase, "h-7 border px-2.5 text-xs text-muted-foreground data-[state=on]:border-primary", className)} {...p} />;
}
export const ToggleGroup = ToggleGroupP.Root;
export function ToggleGroupItem({ className, ...p }: React.ComponentProps<typeof ToggleGroupP.Item>) {
  return <ToggleGroupP.Item className={cn(toggleBase, "h-8 flex-auto px-2 text-xs text-muted-foreground first:rounded-l-md last:rounded-r-md rounded-none border-l first:border-l-0", className)} {...p} />;
}
