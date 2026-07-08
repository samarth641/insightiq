"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Download, FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { formatINR } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const REPORTS = [
  { type: "portfolio", title: "Portfolio Report", desc: "Exposure, NPA, sector & branch risk" },
  { type: "risk", title: "Risk Report", desc: "Stress distribution & expected loss" },
  { type: "branch", title: "Branch Report", desc: "Branch-level performance ranking" },
  { type: "executive", title: "Executive Report", desc: "Leadership summary of portfolio health" },
  { type: "borrower", title: "Borrower Report", desc: "Individual borrower risk dossier" },
];

export default function ReportsPage() {
  const [busy, setBusy] = useState<string | null>(null);

  async function download(kind: "pdf" | "excel") {
    setBusy(kind);
    try {
      const { data } = await api.get("/reports/portfolio/data");
      if (kind === "pdf") await exportPDF(data);
      else await exportExcel(data);
      toast.success(`Portfolio report exported (${kind.toUpperCase()})`);
    } catch {
      toast.error("Export failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Reports"
        description="Generate and export credit intelligence reports"
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => download("excel")} disabled={!!busy}>
              {busy === "excel" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" />}
              Export Excel
            </Button>
            <Button onClick={() => download("pdf")} disabled={!!busy}>
              {busy === "pdf" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
              Export PDF
            </Button>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {REPORTS.map((r) => (
          <Card key={r.type}>
            <CardHeader className="flex-row items-start gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                <FileText className="h-5 w-5" />
              </span>
              <div>
                <CardTitle>{r.title}</CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">{r.desc}</p>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => download("pdf")} disabled={!!busy}>
                  <Download className="h-3.5 w-3.5" /> PDF
                </Button>
                <Button variant="outline" size="sm" onClick={() => download("excel")} disabled={!!busy}>
                  <Download className="h-3.5 w-3.5" /> Excel
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

async function exportPDF(data: any) {
  const { default: jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.text("InsightIQ — Portfolio Report", 14, 20);
  doc.setFontSize(10);
  doc.setTextColor(120);
  doc.text(`Generated ${new Date().toLocaleString()}`, 14, 27);

  const k = data.kpis;
  autoTable(doc, {
    startY: 34,
    head: [["Metric", "Value"]],
    body: [
      ["Portfolio Value", formatINR(k.portfolio_value)],
      ["Total Borrowers", String(k.total_borrowers)],
      ["Total Loans", String(k.total_loans)],
      ["Average Stress", `${k.avg_stress}/100`],
      ["High Risk Accounts", String(k.high_risk)],
      ["Critical Accounts", String(k.critical)],
      ["Expected NPA", formatINR(k.expected_npa)],
    ],
    theme: "striped",
    headStyles: { fillColor: [14, 165, 233] },
  });

  autoTable(doc, {
    head: [["Industry", "Borrowers", "Avg Stress", "Exposure"]],
    body: data.industry_risk.map((i: any) => [i.industry, i.borrowers, i.avg_stress, formatINR(i.exposure)]),
    theme: "striped",
    headStyles: { fillColor: [14, 165, 233] },
  });

  doc.save("insightiq-portfolio-report.pdf");
}

async function exportExcel(data: any) {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  const k = data.kpis;
  const kpiSheet = XLSX.utils.json_to_sheet([
    { Metric: "Portfolio Value", Value: k.portfolio_value },
    { Metric: "Total Borrowers", Value: k.total_borrowers },
    { Metric: "Total Loans", Value: k.total_loans },
    { Metric: "Average Stress", Value: k.avg_stress },
    { Metric: "High Risk", Value: k.high_risk },
    { Metric: "Critical", Value: k.critical },
    { Metric: "Expected NPA", Value: k.expected_npa },
  ]);
  XLSX.utils.book_append_sheet(wb, kpiSheet, "KPIs");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.industry_risk), "Industry Risk");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.branch_ranking), "Branch Ranking");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.region_risk), "Region Risk");
  XLSX.writeFile(wb, "insightiq-portfolio-report.xlsx");
}
