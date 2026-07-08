"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Cpu, Database, Loader2, Moon, RotateCcw, Save, Sparkles, Sun } from "lucide-react";
import { useScoringConfig, useSystemSettings } from "@/lib/hooks";
import { api } from "@/lib/api";
import { useAuth, ROLE_LABELS } from "@/lib/auth";
import { PageHeader } from "@/components/layout/page-header";
import { Tabs } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const TABS = [
  { id: "scoring", label: "Scoring Engine" },
  { id: "appearance", label: "Appearance" },
  { id: "roles", label: "Role Management" },
  { id: "system", label: "System" },
];

export default function SettingsPage() {
  const [tab, setTab] = useState("scoring");
  return (
    <div>
      <PageHeader title="Settings" description="Configure the platform and scoring engine" />
      <div className="mb-4">
        <Tabs tabs={TABS} active={tab} onChange={setTab} />
      </div>
      {tab === "scoring" && <ScoringSettings />}
      {tab === "appearance" && <AppearanceSettings />}
      {tab === "roles" && <RoleSettings />}
      {tab === "system" && <SystemSettings />}
    </div>
  );
}

function ScoringSettings() {
  const qc = useQueryClient();
  const { data, isLoading } = useScoringConfig();
  const [weights, setWeights] = useState<Record<string, number>>({});

  useEffect(() => {
    if (data?.weights) setWeights(data.weights);
  }, [data]);

  const save = useMutation({
    mutationFn: () => api.put("/settings/scoring", { weights }).then((r) => r.data),
    onSuccess: (res) => {
      toast.success(`Engine updated · ${res.updated} borrowers re-scored`);
      qc.invalidateQueries();
    },
  });

  if (isLoading || !data) return <Skeleton className="h-96" />;

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-primary" />
          <CardTitle>Credit Stress Feature Weights</CardTitle>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setWeights(data.defaults)}>
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </Button>
          <Button size="sm" onClick={() => save.mutate()} disabled={save.isPending}>
            {save.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save & Re-score
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <p className="mb-4 text-xs text-muted-foreground">
          Adjust how strongly each signal influences the credit stress score. Saving re-scores the entire portfolio in real time.
        </p>
        <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
          {Object.entries(data.labels).map(([key, label]) => (
            <div key={key}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-muted-foreground">{label as string}</span>
                <span className="font-medium tabular-nums">{(weights[key] ?? 0).toFixed(1)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={2.5}
                step={0.1}
                value={weights[key] ?? 0}
                onChange={(e) => setWeights((w) => ({ ...w, [key]: Number(e.target.value) }))}
                className="w-full accent-[hsl(var(--primary))]"
              />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function AppearanceSettings() {
  const { theme, setTheme } = useTheme();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Appearance</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="mb-3 text-sm text-muted-foreground">Theme</p>
        <div className="flex gap-3">
          {[
            { id: "dark", label: "Dark", icon: Moon },
            { id: "light", label: "Light", icon: Sun },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTheme(t.id)}
                className={`flex items-center gap-2 rounded-lg border px-5 py-3 text-sm transition-colors ${
                  theme === t.id ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted"
                }`}
              >
                <Icon className="h-4 w-4" /> {t.label}
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function RoleSettings() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Role Management</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {Object.entries(ROLE_LABELS).map(([role, label]) => (
          <div key={role} className="flex items-center justify-between rounded-md border border-border bg-surface/50 px-4 py-3">
            <div>
              <p className="text-sm font-medium">{label}</p>
              <p className="text-xs text-muted-foreground">{role}</p>
            </div>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs text-emerald-400">Active</span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function SystemSettings() {
  const { data } = useSystemSettings();
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader className="flex-row items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <CardTitle>Explainable AI</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <Row label="ChatGPT integration" value={data?.ai_enabled ? "Connected" : "Offline (template mode)"} ok={data?.ai_enabled} />
          <Row label="Model" value={data?.openai_model ?? "template-fallback"} />
          <Row label="Scoring model version" value={data?.model_version} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex-row items-center gap-2">
          <Database className="h-4 w-4 text-primary" />
          <CardTitle>Data Layer</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <Row label="Database" value={(data?.database ?? "sqlite").toUpperCase()} />
          <Row label="Application" value={data?.app_name} />
          <Row label="API status" value="Operational" ok />
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value, ok }: { label: string; value?: string; ok?: boolean }) {
  return (
    <div className="flex items-center justify-between border-b border-border py-1.5 last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className={ok ? "font-medium text-emerald-400" : "font-medium"}>{value ?? "—"}</span>
    </div>
  );
}
