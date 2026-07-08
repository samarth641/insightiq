"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Loader2, User, Building2, Factory } from "lucide-react";
import { api } from "@/lib/api";
import { RiskBadge } from "@/components/ui/risk-badge";

export function GlobalSearch() {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any>(null);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  useEffect(() => {
    if (q.trim().length < 2) {
      setResults(null);
      return;
    }
    setLoading(true);
    const t = setTimeout(() => {
      api
        .get("/search", { params: { q } })
        .then((r) => {
          setResults(r.data);
          setOpen(true);
        })
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <div ref={ref} className="relative w-full max-w-md">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        {loading && (
          <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
        )}
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => results && setOpen(true)}
          placeholder="Search borrowers, branches, industries…"
          className="h-9 w-full rounded-md border border-input bg-background/60 pl-9 pr-9 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
      {open && results && (
        <div className="absolute z-50 mt-2 max-h-96 w-full overflow-y-auto rounded-lg border border-border bg-elevated/95 p-2 shadow-2xl backdrop-blur">
          {results.borrowers?.length > 0 && (
            <Group label="Borrowers">
              {results.borrowers.map((b: any) => (
                <button
                  key={b.id}
                  onClick={() => {
                    router.push(`/borrowers/${b.id}`);
                    setOpen(false);
                    setQ("");
                  }}
                  className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm hover:bg-muted"
                >
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="flex-1">
                    {b.name}
                    <span className="ml-2 text-xs text-muted-foreground">{b.external_id}</span>
                  </span>
                  <RiskBadge category={b.category} />
                </button>
              ))}
            </Group>
          )}
          {results.branches?.length > 0 && (
            <Group label="Branches">
              {results.branches.map((b: any) => (
                <div key={b.id} className="flex items-center gap-3 rounded-md px-2 py-2 text-sm">
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                  {b.name} <span className="text-xs text-muted-foreground">{b.code}</span>
                </div>
              ))}
            </Group>
          )}
          {results.industries?.length > 0 && (
            <Group label="Industries">
              {results.industries.map((i: any) => (
                <div key={i.id} className="flex items-center gap-3 rounded-md px-2 py-2 text-sm">
                  <Factory className="h-4 w-4 text-muted-foreground" />
                  {i.name}
                </div>
              ))}
            </Group>
          )}
          {!results.borrowers?.length &&
            !results.branches?.length &&
            !results.industries?.length && (
              <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                No results for “{q}”
              </p>
            )}
        </div>
      )}
    </div>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-1">
      <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      {children}
    </div>
  );
}
