"use client";

import { motion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { Card } from "./card";
import { cn } from "@/lib/utils";

interface Props {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  trend?: number;
  hint?: string;
  accent?: string;
  index?: number;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  trend,
  hint,
  accent = "hsl(var(--primary))",
  index = 0,
}: Props) {
  const positive = (trend ?? 0) <= 0; // lower stress trend = good
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <Card className="relative overflow-hidden p-5">
        <div
          className="absolute right-0 top-0 h-24 w-24 rounded-full opacity-20 blur-2xl"
          style={{ background: accent }}
        />
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {label}
            </p>
            <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums">
              {value}
            </p>
          </div>
          {Icon && (
            <div
              className="grid h-10 w-10 place-items-center rounded-lg"
              style={{ background: `${accent}1f`, color: accent }}
            >
              <Icon className="h-5 w-5" />
            </div>
          )}
        </div>
        {(trend !== undefined || hint) && (
          <div className="mt-3 flex items-center gap-2 text-xs">
            {trend !== undefined && (
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 font-medium",
                  positive ? "text-emerald-400" : "text-red-400"
                )}
              >
                {positive ? (
                  <ArrowDownRight className="h-3 w-3" />
                ) : (
                  <ArrowUpRight className="h-3 w-3" />
                )}
                {Math.abs(trend).toFixed(1)}
              </span>
            )}
            {hint && <span className="text-muted-foreground">{hint}</span>}
          </div>
        )}
      </Card>
    </motion.div>
  );
}
