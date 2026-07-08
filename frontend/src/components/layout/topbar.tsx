"use client";

import { useState } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { Bell, LogOut, Menu, Moon, Sun, UserCircle } from "lucide-react";
import { useAuth, ROLE_LABELS } from "@/lib/auth";
import { GlobalSearch } from "./global-search";
import { Button } from "@/components/ui/button";

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  const initials = (user?.full_name ?? "U")
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("");

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-surface/70 px-4 backdrop-blur-xl lg:px-6">
      <button
        onClick={onMenu}
        className="grid h-9 w-9 place-items-center rounded-md text-muted-foreground hover:bg-muted lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="flex-1">
        <GlobalSearch />
      </div>

      <button
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        className="grid h-9 w-9 place-items-center rounded-md text-muted-foreground hover:bg-muted"
        aria-label="Toggle theme"
      >
        <Sun className="hidden h-4.5 w-4.5 dark:block" />
        <Moon className="h-4.5 w-4.5 dark:hidden" />
      </button>

      <Link
        href="/alerts"
        className="relative grid h-9 w-9 place-items-center rounded-md text-muted-foreground hover:bg-muted"
      >
        <Bell className="h-4.5 w-4.5" />
        <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-red-500" />
      </Link>

      <div className="relative">
        <button
          onClick={() => setMenuOpen((s) => !s)}
          className="flex items-center gap-2.5 rounded-md py-1 pl-1 pr-2 hover:bg-muted"
        >
          <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-sky-400 to-indigo-600 text-xs font-semibold text-white">
            {initials}
          </span>
          <span className="hidden text-left sm:block">
            <span className="block text-xs font-medium leading-none">
              {user?.full_name}
            </span>
            <span className="block text-[11px] text-muted-foreground">
              {ROLE_LABELS[user?.role ?? ""] ?? user?.role}
            </span>
          </span>
        </button>
        {menuOpen && (
          <div
            className="absolute right-0 mt-2 w-52 rounded-lg border border-border bg-elevated/95 p-1.5 shadow-2xl backdrop-blur"
            onMouseLeave={() => setMenuOpen(false)}
          >
            <div className="border-b border-border px-3 py-2">
              <p className="text-sm font-medium">{user?.full_name}</p>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
            </div>
            <Link
              href="/profile"
              onClick={() => setMenuOpen(false)}
              className="mt-1 flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted"
            >
              <UserCircle className="h-4 w-4" /> Profile
            </Link>
            <button
              onClick={logout}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-red-400 hover:bg-red-500/10"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
