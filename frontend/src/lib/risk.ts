export type RiskCategory =
  | "Healthy"
  | "Low Risk"
  | "Moderate"
  | "High Risk"
  | "Critical";

export const RISK_META: Record<
  string,
  { label: string; color: string; bg: string; ring: string; text: string }
> = {
  Healthy: {
    label: "Healthy",
    color: "hsl(var(--success))",
    bg: "bg-emerald-500/10",
    ring: "ring-emerald-500/30",
    text: "text-emerald-400",
  },
  "Low Risk": {
    label: "Low Risk",
    color: "hsl(var(--accent))",
    bg: "bg-sky-500/10",
    ring: "ring-sky-500/30",
    text: "text-sky-400",
  },
  Moderate: {
    label: "Moderate",
    color: "hsl(var(--warning))",
    bg: "bg-amber-500/10",
    ring: "ring-amber-500/30",
    text: "text-amber-400",
  },
  "High Risk": {
    label: "High Risk",
    color: "hsl(var(--danger))",
    bg: "bg-orange-500/10",
    ring: "ring-orange-500/30",
    text: "text-orange-400",
  },
  Critical: {
    label: "Critical",
    color: "hsl(var(--critical))",
    bg: "bg-red-500/10",
    ring: "ring-red-500/30",
    text: "text-red-400",
  },
};

export function riskColor(category: string): string {
  return RISK_META[category]?.color ?? "hsl(var(--muted-foreground))";
}

export const PRIORITY_META: Record<string, { text: string; bg: string }> = {
  Low: { text: "text-slate-300", bg: "bg-slate-500/15" },
  Medium: { text: "text-amber-400", bg: "bg-amber-500/15" },
  High: { text: "text-orange-400", bg: "bg-orange-500/15" },
  Critical: { text: "text-red-400", bg: "bg-red-500/15" },
};
