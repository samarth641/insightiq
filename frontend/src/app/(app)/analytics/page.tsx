"use client";

import { useAnalytics } from "@/lib/hooks";
import { formatINR } from "@/lib/format";
import { riskColor } from "@/lib/risk";
import { PageHeader } from "@/components/layout/page-header";
import { ChartCard } from "@/components/ui/chart-card";
import { Skeleton } from "@/components/ui/skeleton";
import { AreaTrend, BarSeries, Donut, LineTrend } from "@/components/charts";

const PALETTE = ["hsl(199 89% 52%)", "hsl(190 95% 50%)", "hsl(280 80% 60%)", "hsl(152 69% 45%)", "hsl(38 95% 55%)"];

export default function AnalyticsPage() {
  const { data, isLoading } = useAnalytics();
  if (isLoading || !data) {
    return (
      <div>
        <PageHeader title="Analytics" description="Loading…" />
        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-72" />)}
        </div>
      </div>
    );
  }

  const loanDonut = data.loan_distribution.map((l: any, i: number) => ({
    name: l.type,
    value: l.count,
    color: PALETTE[i % PALETTE.length],
  }));
  const catDonut = data.category_distribution.map((c: any) => ({
    name: c.category,
    value: c.count,
    color: riskColor(c.category),
  }));
  const forecast = [
    ...data.portfolio_trend.map((t: any) => ({ label: t.month, actual: t.avg_stress })),
    ...data.risk_forecast.map((f: any) => ({ label: f.month, forecast: f.avg_stress })),
  ];

  return (
    <div>
      <PageHeader title="Analytics" description="Deep-dive charts across the credit portfolio" />

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard title="Portfolio Trend" description="Average stress & alerts" className="lg:col-span-2">
          <AreaTrend
            data={data.portfolio_trend}
            xKey="month"
            series={[
              { key: "avg_stress", name: "Avg Stress", color: "hsl(199 89% 52%)" },
              { key: "alerts", name: "Alerts", color: "hsl(280 80% 60%)" },
            ]}
            height={280}
          />
        </ChartCard>
        <ChartCard title="Risk Distribution" description="Borrowers by band">
          <Donut data={catDonut} height={280} />
        </ChartCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <ChartCard title="Risk Forecast" description="Projected portfolio stress">
          <LineTrend
            data={forecast}
            xKey="label"
            series={[
              { key: "actual", name: "Actual", color: "hsl(199 89% 52%)" },
              { key: "forecast", name: "Forecast", color: "hsl(280 80% 60%)" },
            ]}
          />
        </ChartCard>
        <ChartCard title="Loan Distribution" description="Loans by product type">
          <Donut data={loanDonut} />
        </ChartCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <ChartCard title="Industry Distribution" description="Average stress by sector">
          <BarSeries
            data={data.industry_distribution}
            xKey="industry"
            layout="vertical"
            height={320}
            series={[{ key: "avg_stress", name: "Avg Stress", color: "hsl(38 95% 55%)" }]}
          />
        </ChartCard>
        <ChartCard title="Region Heatmap" description="Average stress by region">
          <BarSeries
            data={data.region_heatmap}
            xKey="region"
            series={[{ key: "avg_stress", name: "Avg Stress", color: "hsl(190 95% 50%)" }]}
            height={320}
          />
        </ChartCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <ChartCard title="Expected Loss by Industry" description="Exposure-weighted">
          <BarSeries
            data={data.industry_distribution}
            xKey="industry"
            layout="vertical"
            height={320}
            series={[{ key: "exposure", name: "Exposure", color: "hsl(0 84% 63%)" }]}
            formatter={(v) => formatINR(v)}
          />
        </ChartCard>
        <ChartCard title="Branch Performance" description="Average stress (lower is better)">
          <BarSeries
            data={data.branch_performance}
            xKey="branch"
            layout="vertical"
            height={320}
            series={[{ key: "avg_stress", name: "Avg Stress", color: "hsl(199 89% 52%)" }]}
          />
        </ChartCard>
      </div>
    </div>
  );
}
