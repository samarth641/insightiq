"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Play, Search, TrendingDown, TrendingUp } from "lucide-react";
import { api } from "@/lib/api";
import { riskColor } from "@/lib/risk";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RiskBadge } from "@/components/ui/risk-badge";
import { ScoreRing } from "@/components/ui/score-ring";
import { LineTrend } from "@/components/charts";
import { EmptyState } from "@/components/ui/empty-state";

const LEVERS = [
  { key: "salary_change_pct", label: "Salary Change", min: -50, max: 50, unit: "%" },
  { key: "business_change_pct", label: "Business Revenue Change", min: -50, max: 50, unit: "%" },
  { key: "interest_rate_change_pct", label: "Interest Rate Change", min: -30, max: 30, unit: "%" },
  { key: "emi_reduction_pct", label: "EMI Restructuring Relief", min: 0, max: 50, unit: "%" },
  { key: "tenure_extension_pct", label: "Tenure Extension", min: 0, max: 50, unit: "%" },
];

export default function ScenarioPage() {
  return (
    <Suspense fallback={null}>
      <ScenarioInner />
    </Suspense>
  );
}

function ScenarioInner() {
  const search = useSearchParams();
  const [borrower, setBorrower] = useState<any>(null);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [params, setParams] = useState<Record<string, number>>(
    Object.fromEntries(LEVERS.map((l) => [l.key, 0]))
  );

  const preId = search.get("borrower");

  useEffect(() => {
    if (preId) {
      api.get(`/borrowers/${preId}`).then((r) =>
        setBorrower({ id: r.data.id, name: r.data.personal.name, category: r.data.risk.category, score: r.data.risk.score })
      );
    }
  }, [preId]);

  useEffect(() => {
    if (q.trim().length < 2) return setResults([]);
    const t = setTimeout(() => {
      api.get("/search", { params: { q } }).then((r) => setResults(r.data.borrowers ?? []));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  const sim = useMutation({
    mutationFn: () =>
      api.post(`/scenario/${borrower.id}/simulate`, params).then((r) => r.data),
  });

  return (
    <div>
      <PageHeader
        title="Scenario Simulator"
        description="Model what-if events and observe the impact on credit stress"
      />

      {!borrower ? (
        <Card className="mx-auto max-w-lg p-6">
          <p className="mb-2 text-sm font-medium">Select a borrower to simulate</p>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search borrower…" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="mt-2 space-y-1">
            {results.map((r) => (
              <button
                key={r.id}
                onClick={() => setBorrower(r)}
                className="flex w-full items-center justify-between rounded-md border border-border px-3 py-2 text-left text-sm hover:border-primary/40"
              >
                <span>{r.name} <span className="text-xs text-muted-foreground">{r.external_id}</span></span>
                <RiskBadge category={r.category} />
              </button>
            ))}
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>{borrower.name}</CardTitle>
              <button className="text-xs text-primary hover:underline" onClick={() => { setBorrower(null); sim.reset(); }}>
                Change
              </button>
            </CardHeader>
            <CardContent className="space-y-5">
              {LEVERS.map((l) => (
                <div key={l.key}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-muted-foreground">{l.label}</span>
                    <span className="font-medium tabular-nums">
                      {params[l.key] > 0 ? "+" : ""}{params[l.key]}{l.unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={l.min}
                    max={l.max}
                    value={params[l.key]}
                    onChange={(e) => setParams((p) => ({ ...p, [l.key]: Number(e.target.value) }))}
                    className="w-full accent-[hsl(var(--primary))]"
                  />
                </div>
              ))}
              <Button className="w-full" onClick={() => sim.mutate()} disabled={sim.isPending}>
                <Play className="h-4 w-4" /> Run Simulation
              </Button>
            </CardContent>
          </Card>

          <div className="lg:col-span-2">
            {sim.data ? (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Card>
                    <CardContent className="flex flex-col items-center pt-6">
                      <p className="mb-3 text-xs uppercase tracking-wide text-muted-foreground">Simulated Score</p>
                      <ScoreRing score={sim.data.new_score} category={sim.data.category} label="New Score" />
                      <div className="mt-3">
                        <RiskBadge category={sim.data.category} />
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="space-y-3 pt-6">
                      <Row label="Base Score" value={sim.data.base_score} />
                      <Row label="New Score" value={sim.data.new_score} color={riskColor(sim.data.category)} />
                      <Row
                        label="Change"
                        value={`${sim.data.delta > 0 ? "+" : ""}${sim.data.delta}`}
                        icon={sim.data.improved ? "down" : "up"}
                      />
                      <Row label="Prob. of Default" value={`${Math.round(sim.data.probability_default * 100)}%`} />
                      <div className="pt-1">
                        <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                          <span>Recovery Probability</span>
                          <span>{Math.round(sim.data.recovery_probability * 100)}%</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${sim.data.recovery_probability * 100}%` }} />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
                <Card>
                  <CardHeader>
                    <CardTitle>Projected Future Trend</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <LineTrend
                      data={sim.data.future_trend.map((f: any) => ({ label: `M+${f.month}`, score: f.score }))}
                      xKey="label"
                      series={[{ key: "score", name: "Projected Score", color: riskColor(sim.data.category) }]}
                    />
                  </CardContent>
                </Card>
              </motion.div>
            ) : (
              <Card className="grid h-full place-items-center">
                <EmptyState icon={Play} title="Adjust the levers and run a simulation" description="Results will appear here." />
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, value, color, icon }: { label: string; value: any; color?: string; icon?: "up" | "down" }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="flex items-center gap-1 text-sm font-semibold" style={{ color }}>
        {icon === "up" && <TrendingUp className="h-3.5 w-3.5 text-red-400" />}
        {icon === "down" && <TrendingDown className="h-3.5 w-3.5 text-emerald-400" />}
        {value}
      </span>
    </div>
  );
}
