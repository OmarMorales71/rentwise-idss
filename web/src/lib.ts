import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const cn = (...i: ClassValue[]) => twMerge(clsx(i));
export const usd = (x: number | null | undefined, digits = 0) =>
  x == null ? "–" : x.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: digits });
export const pct = (x: number | null | undefined, signed = false) =>
  x == null ? "–" : `${signed && x > 0 ? "+" : ""}${(x * 100).toFixed(0)}%`;
export const num = (x: number | null | undefined) => (x == null ? "–" : x.toLocaleString("en-US"));

/** Short demo names for the use cases of the report (key = "UC1:0" = use case, step). */
const DEMO_NAMES: Record<string, string> = {
  "UC1:0": "Maple Court",
  "UC2:0": "Riverside · pets unknown",
  "UC2:1": "Riverside · dogs allowed",
  "UC2:2": "Riverside · no dogs",
  "UC3:0": "The Penthouse",
  "UC4:0": "Harbor View",
  "UC4:1": "Harbor View · flexible budget",
  "UC5:0": "The Lighthouse",
};
export const demoName = (id: string, step: number, i: number) => DEMO_NAMES[`${id}:${step}`] ?? `Listing ${i + 1}`;
