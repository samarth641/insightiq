"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  Landmark,
  Mail,
  MapPin,
  Phone,
  Send,
  Sparkles,
  User,
} from "lucide-react";
import { useBorrower, useBorrowerAI } from "@/lib/hooks";
import { api } from "@/lib/api";
import { formatINR, formatDate, formatPct, timeAgo } from "@/lib/format";
import { RISK_META, riskColor } from "@/lib/risk";
import { FEATURE_SHORT } from "@/lib/features";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { RiskBadge, PriorityBadge } from "@/components/ui/risk-badge";
import { ScoreRing } from "@/components/ui/score-ring";
import { EmptyState } from "@/components/ui/empty-state";
import { AreaTrend, DriverRadar, LineTrend } from "@/components/charts";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "financials", label: "Financials" },
  { id: "risk", label: "Risk & AI" },
  { id: "alerts", label: "Alerts & Actions" },
  { id: "notes", label: "Notes" },
];

export default function BorrowerProfilePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const [tab, setTab] = useState("overview");
  const [note, setNote] = useState("");

  const { data: b, isLoading } = useBorrower(id);
  const { data: ai, isLoading: aiLoading } = useBorrowerAI(id);

  const addNote = useMutation({
    mutationFn: (content: string) =>
      api.post(`/borrowers/${id}/notes`, { content }).then((r) => r.data),
    onSuccess: () => {
      setNote("");
      qc.invalidateQueries({ queryKey: ["borrower", id] });
      toast.success("Note added");
    },
  });

  if (isLoading || !b) return <ProfileSkeleton />;

  const p = b.personal;
  const color = riskColor(b.risk.category);
  const series = b.series;
  const trendData = (series.months ?? []).map((m: string, i: number) => ({
    month: m,
    income: series.income[i],
    expense: series.expense[i],
    cash_flow: series.cash_flow[i],
    balance: series.avg_balance[i],
    savings: series.savings[i],
    gst: series.gst[i],
    upi: series.upi_activity[i],
    withdrawals: series.withdrawals[i],
  }));
  const radar = b.risk.drivers.slice(0, 8).map((d: any) => ({
    label: FEATURE_SHORT[d.key] ?? d.label,
    value: d.value * 100,
  }));

  return (
    <div>
      <button
        onClick={() => router.back()}
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <PageHeader
        title={p.name}
        description={`${b.external_id} · ${p.occupation ?? ""} · ${p.industry ?? ""}`}
        actions={
          <div className="flex items-center gap-2">
            <RiskBadge category={b.risk.category} />
            <Button variant="outline" size="sm" onClick={() => router.push(`/scenario?borrower=${b.id}`)}>
              Run Scenario
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Score + drivers */}
        <Card className="lg:col-span-1">
          <CardContent className="flex flex-col items-center pt-6">
            <ScoreRing score={b.risk.score} category={b.risk.category} />
            <div className="mt-4 grid w-full grid-cols-2 gap-3">
              <Metric label="Prob. of Default" value={formatPct(b.risk.probability_default)} accent="text-red-400" />
              <Metric label="Expected Loss" value={formatINR(b.risk.expected_loss)} />
              <Metric label="Outstanding" value={formatINR(b.outstanding)} />
              <Metric
                label="Trend"
                value={`${b.risk.trend > 0 ? "+" : ""}${b.risk.trend}`}
                accent={b.risk.trend > 0 ? "text-red-400" : "text-emerald-400"}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Top Risk Drivers</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <DriverRadar data={radar} />
            <div className="space-y-2.5">
              {b.risk.drivers.slice(0, 6).map((d: any) => (
                <div key={d.key}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-muted-foreground">{d.label}</span>
                    <span className="font-medium">{Math.round(d.impact_pct)}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${d.impact_pct}%`, background: color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="my-4">
        <Tabs tabs={TABS} active={tab} onChange={setTab} />
      </div>

      {tab === "overview" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Info icon={User} label="Full Name" value={p.name} />
              <Info icon={Mail} label="Email" value={p.email} />
              <Info icon={Phone} label="Phone" value={p.phone} />
              <Info icon={MapPin} label="City" value={p.city} />
              <Info icon={Building2} label="Branch" value={p.branch} />
              <Info icon={CalendarClock} label="Customer Since" value={formatDate(p.customer_since)} />
              <Info icon={User} label="Employment" value={p.employment_type} />
              <Info icon={Landmark} label="Annual Income" value={formatINR(p.annual_income)} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Loan Portfolio ({b.loans.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {b.loans.map((l: any, i: number) => (
                <div key={i} className="rounded-md border border-border bg-surface/50 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{l.loan_type}</span>
                    <span className="text-sm font-semibold">{formatINR(l.outstanding)}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>EMI {formatINR(l.emi_amount)}</span>
                    <span>{l.interest_rate}% p.a.</span>
                    <span>{l.tenure_months}m tenure</span>
                    {l.missed_payments > 0 && (
                      <span className="text-red-400">{l.missed_payments} missed</span>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "financials" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <FinChart title="Income vs Expense" data={trendData} series={[
            { key: "income", name: "Income", color: "hsl(152 69% 45%)" },
            { key: "expense", name: "Expense", color: "hsl(0 84% 63%)" },
          ]} />
          <FinChart title="Cash Flow" data={trendData} series={[
            { key: "cash_flow", name: "Cash Flow", color: "hsl(199 89% 52%)" },
          ]} />
          <FinChart title="Average Balance & Savings" data={trendData} series={[
            { key: "balance", name: "Avg Balance", color: "hsl(190 95% 50%)" },
            { key: "savings", name: "Savings", color: "hsl(152 69% 45%)" },
          ]} />
          <FinChart title="GST Turnover" data={trendData} series={[
            { key: "gst", name: "GST", color: "hsl(38 95% 55%)" },
          ]} />
          <FinChart title="UPI Activity" data={trendData} series={[
            { key: "upi", name: "UPI", color: "hsl(280 80% 60%)" },
          ]} />
          <FinChart title="Cash Withdrawals" data={trendData} series={[
            { key: "withdrawals", name: "Withdrawals", color: "hsl(25 95% 58%)" },
          ]} />
        </div>
      )}

      {tab === "risk" && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Risk Score Timeline & Forecast</CardTitle>
            </CardHeader>
            <CardContent>
              <LineTrend
                data={[
                  ...b.risk_timeline.map((r: any) => ({ label: r.date.slice(0, 7), score: r.score })),
                  ...b.future_prediction.map((f: any) => ({ label: `M+${f.month}`, forecast: f.score })),
                ]}
                xKey="label"
                series={[
                  { key: "score", name: "Historical", color: "hsl(199 89% 52%)" },
                  { key: "forecast", name: "Forecast", color: "hsl(280 80% 60%)" },
                ]}
                height={300}
              />
            </CardContent>
          </Card>

          <Card className="border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" /> AI Risk Explanation
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {aiLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-5/6" />
                  <Skeleton className="h-3 w-4/6" />
                </div>
              ) : (
                <>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {ai?.risk_explanation}
                  </p>
                  <div className="rounded-md border border-border bg-surface/50 p-3">
                    <p className="mb-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                      RM Briefing
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {ai?.rm_briefing}
                    </p>
                  </div>
                  <span className="inline-block rounded-full bg-muted px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                    {ai?.source === "openai" ? "GPT-generated" : "AI narrative (offline)"}
                  </span>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "alerts" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Early Warning Alerts ({b.alerts.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {b.alerts.length ? (
                b.alerts.map((a: any) => (
                  <div key={a.id} className="rounded-md border border-border bg-surface/50 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{a.title}</span>
                      <PriorityBadge priority={a.priority} />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{a.description}</p>
                    <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                      <span>→ {a.recommended_action}</span>
                      <span>{formatPct(a.confidence, 0)} conf.</span>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState title="No active alerts" description="This borrower has no early-warning signals." />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recommended Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {b.recommendations.length ? (
                b.recommendations.map((r: any) => (
                  <div key={r.id} className="flex items-start justify-between rounded-md border border-border bg-surface/50 p-3">
                    <div>
                      <p className="text-sm font-medium">{r.action}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{r.rationale}</p>
                    </div>
                    <PriorityBadge priority={r.priority} />
                  </div>
                ))
              ) : (
                <EmptyState title="No recommendations" />
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "notes" && (
        <Card>
          <CardHeader>
            <CardTitle>Relationship Manager Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4 flex gap-2">
              <Input
                placeholder="Add a note about this borrower…"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && note.trim() && addNote.mutate(note)}
              />
              <Button disabled={!note.trim() || addNote.isPending} onClick={() => addNote.mutate(note)}>
                <Send className="h-4 w-4" /> Add
              </Button>
            </div>
            <div className="space-y-2">
              {b.notes.length ? (
                b.notes.map((n: any) => (
                  <div key={n.id} className="rounded-md border border-border bg-surface/50 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{n.author_name}</span>
                      <span className="text-xs text-muted-foreground">{timeAgo(n.created_at)}</span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{n.content}</p>
                  </div>
                ))
              ) : (
                <EmptyState title="No notes yet" description="Add the first relationship note." />
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Metric({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="rounded-md border border-border bg-surface/50 p-3 text-center">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`mt-1 text-sm font-semibold ${accent ?? ""}`}>{value}</p>
    </div>
  );
}

function Info({ icon: Icon, label, value }: { icon: any; label: string; value?: string | null }) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="mt-0.5 h-4 w-4 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="truncate text-sm">{value ?? "—"}</p>
      </div>
    </div>
  );
}

function FinChart({ title, data, series }: { title: string; data: any[]; series: any[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <AreaTrend data={data} xKey="month" series={series} height={220} formatter={(v) => formatINR(v)} />
      </CardContent>
    </Card>
  );
}

function ProfileSkeleton() {
  return (
    <div>
      <Skeleton className="mb-4 h-6 w-24" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-64" />
        <Skeleton className="h-64 lg:col-span-2" />
      </div>
    </div>
  );
}
