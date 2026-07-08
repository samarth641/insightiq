"use client";

import Link from "next/link";
import { Banknote, PieChart, ShieldAlert, TrendingUp } from "lucide-react";
import { usePortfolio } from "@/lib/hooks";
import { formatINR, formatNumber } from "@/lib/format";
import { riskColor } from "@/lib/risk";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { ChartCard } from "@/components/ui/chart-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { RiskBadge } from "@/components/ui/risk-badge";
import { AreaTrend, BarSeries, Donut } from "@/components/charts";

export default function PortfolioPage() {
  const { data, isLoading } = usePortfolio();
  if (isLoading || !data) {
    return (
      <div>
        <PageHeader title="Portfolio" description="Loading…" />
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }
  const k = data.kpis;
  const donut = data.health.map((c: any) => ({
    name: c.category,
    value: c.count,
    color: riskColor(c.category),
  }));

  return (
    <div>
      <PageHeader title="Portfolio Intelligence" description="Sector, region and branch-level risk analytics" />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Exposure" value={formatINR(k.portfolio_value)} icon={Banknote} index={0} />
        <StatCard label="Expected NPA" value={formatINR(k.expected_npa)} icon={ShieldAlert} accent="hsl(0 84% 63%)" index={1} />
        <StatCard label="Avg Stress" value={k.avg_stress} icon={PieChart} accent="hsl(38 95% 55%)" index={2} hint="/ 100" />
        <StatCard label="At-Risk Accounts" value={formatNumber(k.high_risk + k.critical)} icon={TrendingUp} accent="hsl(25 95% 58%)" index={3} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <ChartCard title="Portfolio Health" description="Distribution across risk bands">
          <Donut data={donut} />
        </ChartCard>
        <ChartCard title="Stress Trend" description="Portfolio average over time" className="lg:col-span-2">
          <AreaTrend
            data={data.monthly_trends}
            xKey="month"
            series={[{ key: "avg_stress", name: "Avg Stress", color: "hsl(199 89% 52%)" }]}
          />
        </ChartCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <ChartCard title="High-Risk Sectors" description="Average stress by industry">
          <BarSeries
            data={data.industry_risk}
            xKey="industry"
            layout="vertical"
            height={320}
            series={[{ key: "avg_stress", name: "Avg Stress", color: "hsl(25 95% 58%)" }]}
          />
        </ChartCard>
        <ChartCard title="Branch Ranking" description="Lower average stress ranks higher">
          <BarSeries
            data={data.branch_ranking}
            xKey="branch"
            layout="vertical"
            height={320}
            series={[{ key: "avg_stress", name: "Avg Stress", color: "hsl(199 89% 52%)" }]}
          />
        </ChartCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <ChartCard title="Region Risk" description="Average stress by region" className="lg:col-span-1">
          <BarSeries
            data={data.region_risk}
            xKey="region"
            series={[{ key: "avg_stress", name: "Avg Stress", color: "hsl(190 95% 50%)" }]}
          />
        </ChartCard>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recovery Opportunities & Emerging Risks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4 grid grid-cols-3 gap-3">
              <MiniStat label="Exposure at Risk" value={formatINR(data.recovery_pipeline.exposure_at_risk)} />
              <MiniStat label="Expected Loss" value={formatINR(data.recovery_pipeline.expected_loss)} accent="text-red-400" />
              <MiniStat label="Recoverable" value={formatINR(data.recovery_pipeline.recoverable)} accent="text-emerald-400" />
            </div>
            <div className="space-y-2">
              {data.top_emerging_risks.map((b: any) => (
                <Link
                  key={b.id}
                  href={`/borrowers/${b.id}`}
                  className="flex items-center justify-between rounded-md border border-border bg-surface/50 px-3 py-2 hover:border-primary/40"
                >
                  <span className="text-sm font-medium">{b.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-red-400">+{b.trend}</span>
                    <RiskBadge category={b.category} />
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function MiniStat({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="rounded-md border border-border bg-surface/50 p-3">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`mt-1 text-sm font-semibold ${accent ?? ""}`}>{value}</p>
    </div>
  );
}
