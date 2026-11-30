"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Input, PasswordInput } from "@/components/ui/primitives";
import { TripTallyLogo } from "@/components/shared/TripTallyLogo";
import { ThemeToggle } from "@/components/shared/ThemeProvider";
import { Lock, Phone, ShieldCheck, ArrowRight, Sparkles } from "lucide-react";
import { toast } from "sonner";

const SEED_ACCOUNTS = [
  { label: "Employee (Arun)", mobile: "9000000006", badge: "EMP001" },
  { label: "Employee (Meena)", mobile: "9000000007", badge: "EMP002" },
  { label: "Employee (Karthik)", mobile: "9000000008", badge: "EMP003" },
  { label: "Verifier (Rajesh)", mobile: "9000000003", badge: "L1" },
  { label: "HR TADA Coord.", mobile: "9000000002", badge: "L2" },
  { label: "Client Auth (Priya)", mobile: "9000000004", badge: "L3" },
  { label: "Finance (Suresh)", mobile: "9000000005", badge: "FIN" },
  { label: "App Admin (Vikram)", mobile: "9000000001", badge: "ADM" },
];

export default function LoginPage() {
  const router = useRouter();
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^\d{10}$/.test(mobile)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed");
        toast.error(data.error || "Login failed");
      } else {
        toast.success(`Welcome, ${data.user.name}`);
        router.push(data.redirectTo);
        router.refresh();
      }
    } catch {
      setError("Unable to reach server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#050611] relative flex items-center justify-center p-4 overflow-hidden">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full bg-violet-600/20 blur-[130px]" />
        <div className="absolute bottom-0 right-1/4 w-[480px] h-[320px] rounded-full bg-cyan-500/15 blur-[120px]" />
      </div>

      {/* Top-right Theme Switcher */}
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <div className="relative z-10 w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Brand Panel */}
        <div className="lg:col-span-5 cosmic-card rounded-3xl p-6 flex flex-col justify-between border border-violet-400/25">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Link href="/" className="text-xs text-slate-400 hover:text-white">
                ← Overview
              </Link>
              <TripTallyLogo size={34} />
            </div>

            <div className="rounded-2xl overflow-hidden border border-[#5FA8D3]/30 bg-gradient-to-br from-[#1B4965] via-[#215575] to-[#3A6F8F] p-6 flex flex-col items-center justify-center text-center relative shadow-soft-md">
              <div className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full bg-[#5FA8D3]/20 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-10 -left-10 w-36 h-36 rounded-full bg-[#62B6CB]/20 blur-2xl" />
              <TripTallyLogo size={56} forceLightText />
              <p className="text-[11px] font-medium tracking-widest uppercase text-[#5FA8D3] mt-3">
                Claim · Track · Approve
              </p>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white">
                Travel &amp; Daily Allowance <span className="text-gradient-brand">Reimagined</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Pipeline: Employee → Verifier (L1) → HR TADA (L2) → Client Authoriser (L3) → Finance.
              </p>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-white/10 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-violet-300 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              Quick Fill Seed Users (pw: TripTally@123)
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {SEED_ACCOUNTS.map((acc) => (
                <button
                  key={acc.mobile}
                  type="button"
                  onClick={() => {
                    setMobile(acc.mobile);
                    setPassword("TripTally@123");
                    setError(null);
                  }}
                  className="text-left rounded-lg border border-white/10 bg-white/[0.03] hover:bg-violet-500/15 hover:border-violet-400/40 px-2.5 py-1.5 transition"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-medium text-slate-200 truncate">
                      {acc.label}
                    </span>
                    <span className="text-[9px] font-mono text-cyan-300">{acc.badge}</span>
                  </div>
                  <p className="text-[10px] font-mono text-slate-500">{acc.mobile}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Sign-In Form */}
        <div className="lg:col-span-7 cosmic-card rounded-3xl p-7 sm:p-10 flex flex-col justify-center border border-violet-400/25">
          <div className="mb-7">
            <div className="inline-flex items-center gap-2 rounded-full bg-violet-500/15 border border-violet-400/30 px-3 py-1 text-xs text-violet-200 mb-3">
              <ShieldCheck className="h-3.5 w-3.5 text-cyan-300" />
              Role-Based Secure Access
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Sign in to TripTally</h1>
            <p className="text-sm text-slate-400 mt-1">
              Enter your 10-digit mobile number and password. Click the eye icon to preview your password.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                10-Digit Mobile Number
              </label>
              <div className="relative">
                <Phone className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <Input
                  type="tel"
                  maxLength={10}
                  inputMode="numeric"
                  placeholder="9000000006"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  className="pl-10"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 z-10 pointer-events-none" />
                <PasswordInput
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10"
                  required
                />
              </div>
            </div>

            <Button type="submit" size="lg" loading={loading} className="w-full">
              Sign In <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="text-[11px] text-slate-500 mt-6 text-center">
            Forgot your password? Contact your App Administrator for an assisted reset.
          </p>
        </div>
      </div>
    </div>
  );
}
