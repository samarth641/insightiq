import { RISK_META, PRIORITY_META } from "@/lib/risk";
import { Badge } from "./badge";
import { cn } from "@/lib/utils";

export function RiskBadge({ category }: { category: string }) {
  const meta = RISK_META[category] ?? RISK_META["Moderate"];
  return (
    <Badge className={cn(meta.bg, meta.text, meta.ring)}>
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ background: meta.color }}
      />
      {category}
    </Badge>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const meta = PRIORITY_META[priority] ?? PRIORITY_META["Medium"];
  return (
    <Badge className={cn(meta.bg, meta.text, "ring-transparent")}>{priority}</Badge>
  );
}
