"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FilePlus2,
  History,
  CheckSquare,
  Users,
  ShieldCheck,
  Database,
  Fuel,
  Route,
  FileWarning,
  CopyCheck,
  Layers,
  FileSpreadsheet,
  Receipt,
  ScrollText,
  Car,
  CalendarClock,
  SlidersHorizontal,
  Settings,
  LogOut,
  Menu,
  X,
  KeyRound,
  Bell,
} from "lucide-react";
import { ROLE_LABELS, UserRole } from "@/lib/constants";
import { AuthUserDTO } from "@/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

const ROLE_NAV: Record<UserRole, NavItem[]> = {
  EMPLOYEE: [
    { label: "Overview", href: "/employee", icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: "New TADA Claim", href: "/employee/new-claim", icon: <FilePlus2 className="h-4 w-4" /> },
    { label: "Claim History", href: "/employee/history", icon: <History className="h-4 w-4" /> },
  ],
  VERIFIER: [
    { label: "Overview & Queue", href: "/verifier", icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: "Assigned Employees", href: "/verifier/employees", icon: <Users className="h-4 w-4" /> },
    { label: "Decision History", href: "/verifier/history", icon: <CheckSquare className="h-4 w-4" /> },
  ],
  CLIENT_AUTHORISER: [
    { label: "Approval Queue", href: "/client-authoriser", icon: <ShieldCheck className="h-4 w-4" /> },
    { label: "All Saved Claims", href: "/client-authoriser/all-claims", icon: <Database className="h-4 w-4" /> },
  ],
  HR_TADA_COORDINATOR: [
    { label: "Dashboard", href: "/hr", icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: "All TADA Claims", href: "/hr/claims", icon: <Database className="h-4 w-4" /> },
    { label: "Employee Master", href: "/hr/employees", icon: <Users className="h-4 w-4" /> },
    { label: "Fuel Verification", href: "/hr/fuel", icon: <Fuel className="h-4 w-4" /> },
    { label: "Distance Verify", href: "/hr/distance", icon: <Route className="h-4 w-4" /> },
    { label: "Missing Docs", href: "/hr/missing-docs", icon: <FileWarning className="h-4 w-4" /> },
    { label: "Duplicate Claims", href: "/hr/duplicates", icon: <CopyCheck className="h-4 w-4" /> },
    { label: "Claim Batches", href: "/hr/batches", icon: <Layers className="h-4 w-4" /> },
    { label: "PDF / Excel Packs", href: "/hr/exports", icon: <FileSpreadsheet className="h-4 w-4" /> },
    { label: "Invoice Tracking", href: "/hr/invoices", icon: <Receipt className="h-4 w-4" /> },
    { label: "Audit Reports", href: "/hr/audit", icon: <ScrollText className="h-4 w-4" /> },
  ],
  FINANCE: [
    { label: "Finance Overview", href: "/finance", icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: "Invoice Requests", href: "/finance/invoices", icon: <Receipt className="h-4 w-4" /> },
    { label: "Payments & Closure", href: "/finance/payments", icon: <CheckSquare className="h-4 w-4" /> },
  ],
  ADMIN: [
    { label: "Admin Overview", href: "/admin", icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: "User Management", href: "/admin/users", icon: <Users className="h-4 w-4" /> },
    { label: "Employees & Vehicles", href: "/admin/masters", icon: <Car className="h-4 w-4" /> },
    { label: "Claim Cycles", href: "/admin/cycles", icon: <CalendarClock className="h-4 w-4" /> },
    { label: "Allowance Policies", href: "/admin/policies", icon: <SlidersHorizontal className="h-4 w-4" /> },
    { label: "System Settings", href: "/admin/settings", icon: <Settings className="h-4 w-4" /> },
  ],
};

export function AppShell({
  role,
  title,
  subtitle,
  children,
}: {
  role: UserRole;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUserDTO | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) setUser(d.user);
      })
      .catch(() => {});
  }, []);

  const navItems = ROLE_NAV[role] || [];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.success("Logged out securely");
    router.push("/login");
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#080a18]/95 border-r border-violet-500/15 backdrop-blur-xl">
      {/* Brand Header with Uploaded TripTally Logo */}
      <div className="p-4 border-b border-violet-500/15">
        <Link href={navItems[0]?.href || "/"} className="flex items-center gap-3 group">
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-violet-400/40 shadow-glow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.jpg"
              alt="TripTally Logo"
              className="h-full w-full object-cover group-hover:scale-105 transition-transform"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-base tracking-tight text-white">Trip</span>
              <span className="font-bold text-base tracking-tight text-gradient-brand">Tally</span>
            </div>
            <p className="text-[11px] text-violet-300/80 truncate">
              {ROLE_LABELS[role]}
            </p>
          </div>
        </Link>
      </div>

      {/* Role-Filtered Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== navItems[0]?.href && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all",
                active
                  ? "bg-gradient-to-r from-violet-600/85 to-indigo-600/60 text-white border border-violet-400/35 shadow-glow-sm"
                  : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
              )}
            >
              <span className={cn(active ? "text-cyan-200" : "text-slate-400")}>
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Operational Status + Account Actions (Resq.io style) */}
      <div className="p-3 border-t border-violet-500/15 space-y-2">
        <div className="rounded-xl bg-[#0d1127] border border-violet-500/15 px-3 py-2.5 flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-emerald-300">All Systems Operational</p>
            <p className="text-[10px] text-slate-500 truncate">Local OCR & Audit Active</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Link
            href="/reset-password"
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-xs text-slate-300 hover:bg-white/10 hover:text-white transition"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Password
          </Link>
          <button
            onClick={handleLogout}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-2.5 py-2 text-xs text-rose-300 hover:bg-rose-500/20 transition"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#050611] relative flex">
      {/* Subtle Cosmic Ambient Top Glow */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-80 cosmic-orb-top z-0" />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen z-20">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] h-full relative z-10">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <button
            onClick={() => setMobileOpen(false)}
            className="fixed top-4 right-4 z-20 rounded-full bg-obsidian-800 p-2 text-white border border-violet-500/30"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 relative z-10 flex flex-col">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-20 border-b border-violet-500/15 bg-[#070917]/85 backdrop-blur-xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-xl border border-violet-500/25 bg-white/5 p-2 text-slate-200 hover:bg-white/10"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold text-white truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-slate-400 truncate hidden sm:block">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2 rounded-full border border-violet-500/20 bg-white/[0.03] px-3 py-1.5 text-xs text-slate-300">
              <Bell className="h-3.5 w-3.5 text-violet-400" />
              <span>{ROLE_LABELS[role]}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="hidden md:block text-right">
                <p className="text-xs font-medium text-white leading-tight">
                  {user?.name || "Loading..."}
                </p>
                <p className="text-[11px] text-slate-400">{user?.mobile || ""}</p>
              </div>
              <div className="h-9 w-9 rounded-full bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center text-sm font-bold text-white shadow-glow-sm">
                {(user?.name || "T").charAt(0).toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
