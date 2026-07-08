"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  ArrowUpDown,
} from "lucide-react";
import { useBorrowers, useMeta } from "@/lib/hooks";
import { formatINR } from "@/lib/format";
import { RISK_META } from "@/lib/risk";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { RiskBadge } from "@/components/ui/risk-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";

export default function BorrowersPage() {
  const router = useRouter();
  const { data: meta } = useMeta();
  const [filters, setFilters] = useState({
    search: "",
    category: "",
    industry_id: "",
    branch_id: "",
    sort_by: "score",
    order: "desc",
    page: 1,
    page_size: 12,
  });

  const params = Object.fromEntries(
    Object.entries(filters).filter(([, v]) => v !== "" && v !== null)
  );
  const { data, isFetching } = useBorrowers(params);

  const update = (patch: Partial<typeof filters>) =>
    setFilters((f) => ({ ...f, ...patch, page: patch.page ?? 1 }));

  const toggleSort = (field: string) =>
    update({
      sort_by: field,
      order: filters.sort_by === field && filters.order === "desc" ? "asc" : "desc",
    });

  return (
    <div>
      <PageHeader
        title="Borrowers"
        description={`${data?.total?.toLocaleString?.() ?? "—"} borrowers monitored`}
      />

      <Card className="mb-4 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name or ID…"
              className="pl-9"
              value={filters.search}
              onChange={(e) => update({ search: e.target.value })}
            />
          </div>
          <Select
            className="w-40"
            value={filters.category}
            onChange={(e) => update({ category: e.target.value })}
          >
            <option value="">All categories</option>
            {Object.keys(RISK_META).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Select
            className="w-44"
            value={filters.industry_id}
            onChange={(e) => update({ industry_id: e.target.value })}
          >
            <option value="">All industries</option>
            {meta?.industries?.map((i: any) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </Select>
          <Select
            className="w-44"
            value={filters.branch_id}
            onChange={(e) => update({ branch_id: e.target.value })}
          >
            <option value="">All branches</option>
            {meta?.branches?.map((b: any) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
          <Button variant="outline" size="sm" onClick={() => toggleSort("score")}>
            <ArrowUpDown className="h-3.5 w-3.5" /> Score
          </Button>
        </div>
      </Card>

      {isFetching && !data ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : data?.items?.length ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {data.items.map((b: any) => (
              <button
                key={b.id}
                onClick={() => router.push(`/borrowers/${b.id}`)}
                className="group text-left"
              >
                <Card className="h-full p-4 transition-all hover:border-primary/40 hover:shadow-glow">
                  <div className="flex items-start justify-between">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{b.name}</p>
                      <p className="text-xs text-muted-foreground">{b.external_id}</p>
                    </div>
                    <RiskBadge category={b.category} />
                  </div>
                  <div className="mt-3 flex items-end justify-between">
                    <div>
                      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                        Stress Score
                      </p>
                      <p
                        className="text-2xl font-bold tabular-nums"
                        style={{ color: RISK_META[b.category]?.color }}
                      >
                        {b.score}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                        Outstanding
                      </p>
                      <p className="text-sm font-medium">{formatINR(b.outstanding)}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                    <span className="truncate">{b.industry}</span>
                    <span
                      className={
                        b.trend > 0 ? "text-red-400" : "text-emerald-400"
                      }
                    >
                      {b.trend > 0 ? "▲" : "▼"} {Math.abs(b.trend)}
                    </span>
                  </div>
                </Card>
              </button>
            ))}
          </div>

          <div className="mt-5 flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Page {data.page} of {data.pages}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={filters.page <= 1}
                onClick={() => update({ page: filters.page - 1 })}
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={filters.page >= (data.pages ?? 1)}
                onClick={() => update({ page: filters.page + 1 })}
              >
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      ) : (
        <EmptyState
          icon={SlidersHorizontal}
          title="No borrowers match your filters"
          description="Try adjusting the search or filter criteria."
        />
      )}
    </div>
  );
}
