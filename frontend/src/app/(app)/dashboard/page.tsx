"use client";

import Link from "next/link";
import {
  AlertTriangle,
  Banknote,
  Bell,
  Gauge,
  Landmark,
  ShieldAlert,
  TrendingUp,
  Users,
} from "lucide-react";
import { useExecutiveDashboard, useExecutiveAISummary } from "@/lib/hooks";
import { formatINR, formatNumber } from "@/lib/format";
import { riskColor, RISK_META } from "@/lib/risk";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { ChartCard } from "@/components/ui/chart-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { RiskBadge } from "@/components/ui/risk-badge";
import { AISummaryCard } from "@/components/ai-summary";
import { AreaTrend, BarSeries, Donut } from "@/components/charts";

export default function DashboardPage() {
  const { data, isLoading } = useExecutiveDashboard();
  const { data: ai, isLoading: aiLoading } = useExecutiveAISummary();

  if (isLoading || !data) return <DashboardSkeleton />;

  const k = data.kpis;
  const donut = data.category_distribution.map((c: any) => ({
    name: c.category,
    value: c.count,
    color: riskColor(c.category),
  }));

  return (
    <div>
      <PageHeader
        title="Executive Dashboard"
        description="Portfolio-wide credit intelligence and early-warning overview"
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Portfolio Value" value={formatINR(k.portfolio_value)} icon={Banknote} accent="hsl(199 89% 52%)" index={0} hint={`${formatNumber(k.total_loans)} active loans`} />
        <StatCard label="Total Borrowers" value={formatNumber(k.total_borrowers)} icon={Users} accent="hsl(190 95% 50%)" index={1} />
        <StatCard label="Avg Credit Stress" value={`${k.avg_stress}`} icon={Gauge} accent="hsl(38 95% 55%)" index={2} hint="/ 100" />
        <StatCard label="Expected NPA" value={formatINR(k.expected_npa)} icon={ShieldAlert} accent="hsl(0 84% 63%)" index={3} hint="EL @ 45% LGD" />
        <StatCard label="High Risk Accounts" value={formatNumber(k.high_risk)} icon={AlertTriangle} accent="hsl(25 95% 58%)" index={4} />
        <StatCard label="Critical Accounts" value={formatNumber(k.critical)} icon={ShieldAlert} accent="hsl(0 84% 63%)" index={5} />
        <StatCard label="Today's Alerts" value={formatNumber(k.todays_alerts)} icon={Bell} accent="hsl(280 80% 60%)" index={6} />
        <StatCard label="Total Loans" value={formatNumber(k.total_loans)} icon={Landmark} accent="hsl(152 69% 45%)" index={7} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <ChartCard
          title="Portfolio Stress Trend"
          description="Average credit stress & alert volume over time"
          className="lg:col-span-2"
        >
          <AreaTrend
            data={data.monthly_trends}
            xKey="month"
            series={[
              { key: "avg_stress", name: "Avg Stress", color: "hsl(199 89% 52%)" },
              { key: "alerts", name: "Alerts", color: "hsl(280 80% 60%)" },
            ]}
          />
        </ChartCard>

        <ChartCard title="Portfolio Health" description="Borrowers by risk category">
          <Donut data={donut} />
        </ChartCard>
      </div>

      <div className="mt-4">
        <AISummaryCard text={ai?.summary} source={ai?.source} loading={aiLoading} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <ChartCard title="Industry Risk Distribution" description="Average stress by sector" className="lg:col-span-2">
          <BarSeries
            data={data.industry_distribution.slice(0, 8)}
            xKey="industry"
            layout="vertical"
            height={300}
            series={[{ key: "avg_stress", name: "Avg Stress", color: "hsl(38 95% 55%)" }]}
          />
        </ChartCard>

        <Card>
          <CardHeader>
            <CardTitle>Top Emerging Risks</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.top_emerging_risks.map((b: any) => (
              <Link
                key={b.id}
                href={`/borrowers/${b.id}`}
                className="flex items-center justify-between rounded-md border border-border bg-surface/50 px-3 py-2 transition-colors hover:border-primary/40"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{b.name}</p>
                  <p className="text-xs text-muted-foreground">{b.industry}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-0.5 text-xs font-medium text-red-400">
                    <TrendingUp className="h-3 w-3" />+{b.trend}
                  </span>
                  <RiskBadge category={b.category} />
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <ChartCard title="Branch Performance" description="Ranked by average stress (lower is better)" className="lg:col-span-2">
          <BarSeries
            data={data.branch_performance}
            xKey="branch"
            layout="vertical"
            height={320}
            series={[{ key: "avg_stress", name: "Avg Stress", color: "hsl(199 89% 52%)" }]}
          />
        </ChartCard>

        <Card>
          <CardHeader>
            <CardTitle>Recovery Pipeline</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <PipelineRow label="Stressed Accounts" value={formatNumber(data.recovery_pipeline.stressed_accounts)} />
            <PipelineRow label="Exposure at Risk" value={formatINR(data.recovery_pipeline.exposure_at_risk)} />
            <PipelineRow label="Expected Loss" value={formatINR(data.recovery_pipeline.expected_loss)} accent="text-red-400" />
            <PipelineRow label="Recoverable" value={formatINR(data.recovery_pipeline.recoverable)} accent="text-emerald-400" />
            <div className="pt-2">
              <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                <span>Recovery potential</span>
                <span>
                  {Math.round(
                    (data.recovery_pipeline.recoverable /
                      Math.max(1, data.recovery_pipeline.exposure_at_risk)) *
                      100
                  )}
                  %
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{
                    width: `${Math.min(
                      100,
                      (data.recovery_pipeline.recoverable /
                        Math.max(1, data.recovery_pipeline.exposure_at_risk)) *
                        100
                    )}%`,
                  }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <ChartCard title="Regional Performance" description="Average stress by region">
          <BarSeries
            data={data.regional_performance}
            xKey="region"
            series={[{ key: "avg_stress", name: "Avg Stress", color: "hsl(190 95% 50%)" }]}
          />
        </ChartCard>
        <Card>
          <CardHeader>
            <CardTitle>Risk Band Legend</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2">
            {Object.entries(RISK_META).map(([k, v]) => (
              <div key={k} className="flex items-center gap-2 rounded-md border border-border px-3 py-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: v.color }} />
                <span className="text-sm">{k}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function PipelineRow({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={`text-sm font-semibold ${accent ?? ""}`}>{value}</span>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div>
      <PageHeader title="Executive Dashboard" description="Loading portfolio intelligence…" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-80 lg:col-span-2" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}
