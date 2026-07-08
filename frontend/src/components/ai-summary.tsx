"use client";

import { Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function AISummaryCard({
  title = "Executive AI Summary",
  text,
  source,
  loading,
}: {
  title?: string;
  text?: string;
  source?: string;
  loading?: boolean;
}) {
  return (
    <Card className="relative overflow-hidden border-primary/20">
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-primary/10 via-transparent to-accent/5" />
      <div className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-md bg-primary/15 text-primary">
              <Sparkles className="h-4 w-4" />
            </span>
            <h3 className="text-sm font-semibold">{title}</h3>
          </div>
          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
            {source === "openai" ? "GPT-generated" : "AI narrative"}
          </span>
        </div>
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-11/12" />
            <Skeleton className="h-3 w-4/5" />
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
        )}
      </div>
    </Card>
  );
}
