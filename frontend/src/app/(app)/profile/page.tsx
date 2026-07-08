"use client";

import { Mail, Shield, LogOut, Building2 } from "lucide-react";
import { useAuth, ROLE_LABELS } from "@/lib/auth";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const initials = (user?.full_name ?? "U").split(" ").map((n) => n[0]).slice(0, 2).join("");

  return (
    <div>
      <PageHeader title="Profile" description="Your account and preferences" />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardContent className="flex flex-col items-center pt-8">
            <span className="grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-sky-400 to-indigo-600 text-2xl font-bold text-white">
              {initials}
            </span>
            <p className="mt-4 text-lg font-semibold">{user?.full_name}</p>
            <p className="text-sm text-muted-foreground">{user?.email}</p>
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <Shield className="h-3.5 w-3.5" />
              {ROLE_LABELS[user?.role ?? ""] ?? user?.role}
            </span>
            <Button variant="danger" size="sm" className="mt-6" onClick={logout}>
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Account Details</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label="Full Name" value={user?.full_name} />
              <Field label="Email" value={user?.email} icon={Mail} />
              <Field label="Role" value={ROLE_LABELS[user?.role ?? ""] ?? user?.role} icon={Shield} />
              <Field label="Branch" value={user?.branch_id ? `Branch #${user.branch_id}` : "All branches"} icon={Building2} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs text-muted-foreground">Current password</label>
                <Input type="password" placeholder="••••••••" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-muted-foreground">New password</label>
                <Input type="password" placeholder="••••••••" />
              </div>
              <div className="sm:col-span-2">
                <Button size="sm">Update password</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, icon: Icon }: { label: string; value?: string | null; icon?: any }) {
  return (
    <div className="rounded-md border border-border bg-surface/50 p-3">
      <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-muted-foreground">
        {Icon && <Icon className="h-3 w-3" />} {label}
      </p>
      <p className="mt-1 text-sm">{value ?? "—"}</p>
    </div>
  );
}
