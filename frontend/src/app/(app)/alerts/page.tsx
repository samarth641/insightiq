"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bell, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useAlerts, useAlertSummary } from "@/lib/hooks";
import { api } from "@/lib/api";
import { formatPct, timeAgo } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PriorityBadge } from "@/components/ui/risk-badge";
import { EmptyState } from "@/components/ui/empty-state";

export default function AlertsPage() {
  const qc = useQueryClient();
  const { data: summary } = useAlertSummary();
  const [filters, setFilters] = useState({ priority: "", status: "", page: 1, page_size: 20 });
  const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ""));
  const { data, isFetching } = useAlerts(params);

  const resolve = useMutation({
    mutationFn: (aid: number) => api.patch(`/alerts/${aid}`, { status: "resolved" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["alerts"] });
      toast.success("Alert resolved");
    },
  });

  const byPriority = Object.fromEntries(
    (summary?.by_priority ?? []).map((p: any) => [p.priority, p.count])
  );

  return (
    <div>
      <PageHeader title="Early Warning Alerts" description="Proactive stress signals detected before default" />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Alerts" value={summary?.total ?? "—"} icon={Bell} index={0} />
        <StatCard label="Critical" value={byPriority["Critical"] ?? 0} accent="hsl(0 84% 63%)" index={1} />
        <StatCard label="High" value={byPriority["High"] ?? 0} accent="hsl(25 95% 58%)" index={2} />
        <StatCard label="Open" value={summary?.open ?? 0} accent="hsl(38 95% 55%)" index={3} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Alert Feed</CardTitle>
            <div className="flex gap-2">
              <Select
                className="w-32"
                value={filters.priority}
                onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value, page: 1 }))}
              >
                <option value="">All priority</option>
                {["Critical", "High", "Medium", "Low"].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </Select>
              <Select
                className="w-32"
                value={filters.status}
                onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
              >
                <option value="">All status</option>
                <option value="open">Open</option>
                <option value="resolved">Resolved</option>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {isFetching && !data ? (
              <div className="space-y-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-16" />
                ))}
              </div>
            ) : data?.items?.length ? (
              <div className="space-y-2">
                {data.items.map((a: any) => (
                  <div key={a.id} className="rounded-md border border-border bg-surface/50 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">{a.title}</span>
                          <PriorityBadge priority={a.priority} />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">{a.description}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <Link href={`/borrowers/${a.borrower_id}`} className="text-primary hover:underline">
                            {a.borrower_name}
                          </Link>
                          <span>→ {a.recommended_action}</span>
                          <span>{formatPct(a.confidence, 0)} conf.</span>
                          <span>{timeAgo(a.created_at)}</span>
                        </div>
                      </div>
                      {a.status !== "resolved" ? (
                        <Button variant="outline" size="sm" onClick={() => resolve.mutate(a.id)}>
                          <Check className="h-3.5 w-3.5" /> Resolve
                        </Button>
                      ) : (
                        <span className="text-xs text-emerald-400">Resolved</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState icon={Bell} title="No alerts found" description="No alerts match the selected filters." />
            )}

            {data && data.pages > 1 && (
              <div className="mt-4 flex items-center justify-between">
                <p className="text-xs text-muted-foreground">Page {data.page} of {data.pages}</p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled={filters.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" disabled={filters.page >= data.pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Alerts by Type</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {summary?.by_type?.slice(0, 10).map((t: any) => (
              <div key={t.type} className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">{t.type}</span>
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium">{t.count}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
