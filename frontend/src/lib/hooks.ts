"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "./api";

const get = (url: string, params?: Record<string, unknown>) =>
  api.get(url, { params }).then((r) => r.data);

export const useExecutiveDashboard = () =>
  useQuery({ queryKey: ["dashboard"], queryFn: () => get("/dashboard/executive") });

export const useExecutiveAISummary = () =>
  useQuery({
    queryKey: ["dashboard", "ai"],
    queryFn: () => get("/dashboard/executive/ai-summary"),
  });

export const useRmDashboard = () =>
  useQuery({ queryKey: ["rm"], queryFn: () => get("/dashboard/rm") });

export const useBorrowers = (params: Record<string, unknown>) =>
  useQuery({
    queryKey: ["borrowers", params],
    queryFn: () => get("/borrowers", params),
    placeholderData: (prev) => prev,
  });

export const useBorrower = (id: string | number) =>
  useQuery({
    queryKey: ["borrower", id],
    queryFn: () => get(`/borrowers/${id}`),
    enabled: !!id,
  });

export const useBorrowerAI = (id: string | number) =>
  useQuery({
    queryKey: ["borrower", id, "ai"],
    queryFn: () => get(`/borrowers/${id}/ai-explanation`),
    enabled: !!id,
  });

export const usePortfolio = () =>
  useQuery({ queryKey: ["portfolio"], queryFn: () => get("/portfolio") });

export const useAlerts = (params: Record<string, unknown>) =>
  useQuery({
    queryKey: ["alerts", params],
    queryFn: () => get("/alerts", params),
    placeholderData: (prev) => prev,
  });

export const useAlertSummary = () =>
  useQuery({ queryKey: ["alerts", "summary"], queryFn: () => get("/alerts/summary") });

export const useAnalytics = () =>
  useQuery({ queryKey: ["analytics"], queryFn: () => get("/analytics") });

export const useAIInsights = () =>
  useQuery({ queryKey: ["ai-insights"], queryFn: () => get("/ai-insights") });

export const useScoringConfig = () =>
  useQuery({ queryKey: ["settings", "scoring"], queryFn: () => get("/settings/scoring") });

export const useSystemSettings = () =>
  useQuery({ queryKey: ["settings", "system"], queryFn: () => get("/settings/system") });

export const useMeta = () =>
  useQuery({
    queryKey: ["meta"],
    queryFn: async () => {
      const [industries, branches, regions] = await Promise.all([
        get("/meta/industries"),
        get("/meta/branches"),
        get("/meta/regions"),
      ]);
      return { industries, branches, regions };
    },
  });
