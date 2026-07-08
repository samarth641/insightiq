"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Logo } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(4, "Password is required"),
});
type FormData = z.infer<typeof schema>;

const DEMO = [
  { role: "Executive", email: "executive@insightiq.bank" },
  { role: "Risk Officer", email: "risk@insightiq.bank" },
  { role: "Relationship Mgr", email: "rm@insightiq.bank" },
];

export default function LoginPage() {
  const { login } = useAuth();
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: "executive@insightiq.bank", password: "Insight@123" },
  });

  async function onSubmit(data: FormData) {
    setLoading(true);
    try {
      await login(data.email, data.password);
      toast.success("Welcome back to InsightIQ");
    } catch {
      toast.error("Invalid email or password");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand / marketing panel */}
      <div className="relative hidden overflow-hidden border-r border-border bg-surface/40 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="absolute inset-0 -z-10 opacity-60"
          style={{
            backgroundImage:
              "radial-gradient(40rem 40rem at 20% 10%, hsl(199 89% 25% / 0.25), transparent), radial-gradient(40rem 40rem at 90% 90%, hsl(250 80% 35% / 0.2), transparent)",
          }}
        />
        <Logo />
        <div className="max-w-md">
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl font-bold leading-tight tracking-tight"
          >
            Predict Risk.
            <br />
            Enable Action.
            <br />
            <span className="text-primary">Protect Growth.</span>
          </motion.h1>
          <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
            Detect early signs of borrower financial stress before loans turn into
            NPAs. Explainable AI, dynamic credit-stress scoring, and portfolio
            intelligence — in one enterprise platform.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-3">
            {[
              ["1,000+", "Borrowers"],
              ["18", "Risk Signals"],
              ["Real-time", "Scoring"],
            ].map(([a, b]) => (
              <div key={b} className="rounded-lg border border-border bg-surface/60 p-3">
                <p className="text-lg font-bold text-primary">{a}</p>
                <p className="text-[11px] text-muted-foreground">{b}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          Internal banking platform · Role-based access · Audit logged
        </p>
      </div>

      {/* Auth form */}
      <div className="flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-sm"
        >
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <h2 className="text-2xl font-bold tracking-tight">Sign in</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Access your credit intelligence workspace
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Work email
              </label>
              <Input type="email" placeholder="you@insightiq.bank" {...register("email")} />
              {errors.email && (
                <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>
              )}
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-medium text-muted-foreground">Password</label>
                <a href="/forgot-password" className="text-xs text-primary hover:underline">
                  Forgot?
                </a>
              </div>
              <div className="relative">
                <Input
                  type={show ? "text" : "password"}
                  placeholder="••••••••"
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-red-400">{errors.password.message}</p>
              )}
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Sign in
            </Button>
          </form>

          <div className="mt-8">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
              Demo accounts · password Insight@123
            </p>
            <div className="mt-2 grid gap-2">
              {DEMO.map((d) => (
                <button
                  key={d.email}
                  onClick={() => {
                    setValue("email", d.email);
                    setValue("password", "Insight@123");
                  }}
                  className="flex items-center justify-between rounded-md border border-border bg-surface/50 px-3 py-2 text-left text-xs transition-colors hover:border-primary/40 hover:bg-surface"
                >
                  <span className="font-medium">{d.role}</span>
                  <span className="text-muted-foreground">{d.email}</span>
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
