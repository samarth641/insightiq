"use client";

import { motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, Sparkles } from "lucide-react";
import { useAIInsights, useExecutiveAISummary } from "@/lib/hooks";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { AISummaryCard } from "@/components/ai-summary";
import { Skeleton } from "@/components/ui/skeleton";

const SEV = {
  high: { icon: AlertCircle, color: "text-red-400", bg: "bg-red-500/10", ring: "ring-red-500/20" },
  medium: { icon: Info, color: "text-amber-400", bg: "bg-amber-500/10", ring: "ring-amber-500/20" },
  low: { icon: CheckCircle2, color: "text-emerald-400", bg: "bg-emerald-500/10", ring: "ring-emerald-500/20" },
} as const;

export default function AIInsightsPage() {
  const { data, isLoading } = useAIInsights();
  const { data: exec, isLoading: execLoading } = useExecutiveAISummary();

  return (
    <div>
      <PageHeader
        title="AI Insights"
        description="Natural-language intelligence generated from backend risk metrics"
      />

      <div className="mb-4">
        <AISummaryCard text={exec?.summary} source={exec?.source} loading={execLoading} />
      </div>

      <div className="mb-3 flex items-center gap-2 text-xs text-muted-foreground">
        <Sparkles className="h-3.5 w-3.5 text-primary" />
        Insights are worded by AI but every metric is computed by the scoring engine.
      </div>

      {isLoading ? (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {data?.insights?.map((ins: any, i: number) => {
            const sev = SEV[(ins.severity as keyof typeof SEV)] ?? SEV.medium;
            const Icon = sev.icon;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
              >
                <Card className={`ring-1 ring-inset ${sev.ring}`}>
                  <CardContent className="flex gap-3 pt-5">
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${sev.bg} ${sev.color}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <p className="text-sm leading-relaxed">{ins.text}</p>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
