"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  PieChart,
  Bell,
  BarChart3,
  Sparkles,
  FileText,
  SlidersHorizontal,
  Settings,
  UserCircle,
} from "lucide-react";
import { Logo } from "@/components/brand";
import { cn } from "@/lib/utils";

const NAV = [
  { section: "Overview", items: [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/borrowers", label: "Borrowers", icon: Users },
    { href: "/portfolio", label: "Portfolio", icon: PieChart },
  ]},
  { section: "Intelligence", items: [
    { href: "/alerts", label: "Alerts", icon: Bell },
    { href: "/analytics", label: "Analytics", icon: BarChart3 },
    { href: "/ai-insights", label: "AI Insights", icon: Sparkles },
    { href: "/scenario", label: "Scenario Simulator", icon: SlidersHorizontal },
  ]},
  { section: "Workspace", items: [
    { href: "/reports", label: "Reports", icon: FileText },
    { href: "/settings", label: "Settings", icon: Settings },
    { href: "/profile", label: "Profile", icon: UserCircle },
  ]},
];

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <aside className="flex h-full w-64 flex-col border-r border-border bg-surface/60">
      <div className="flex h-16 items-center border-b border-border px-5">
        <Logo />
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {NAV.map((group) => (
          <div key={group.section} className="mb-5">
            <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {group.section}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active =
                  pathname === item.href || pathname.startsWith(item.href + "/");
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "group flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                      active
                        ? "bg-primary/10 font-medium text-primary"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 transition-colors",
                        active ? "text-primary" : "group-hover:text-foreground"
                      )}
                    />
                    {item.label}
                    {active && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-border p-4">
        <div className="rounded-lg bg-gradient-to-br from-primary/15 to-accent/10 p-3">
          <p className="text-xs font-medium">Model v1.0.0</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Explainable weighted engine · 18 signals
          </p>
        </div>
      </div>
    </aside>
  );
}
