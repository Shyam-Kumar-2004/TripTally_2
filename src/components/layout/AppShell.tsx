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
  Database,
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
  GitBranch,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { ROLE_LABELS, UserRole } from "@/lib/constants";
import { AuthUserDTO } from "@/types";
import { cn } from "@/lib/utils";
import { TripTallyLogo } from "@/components/shared/TripTallyLogo";
import { ThemeToggle } from "@/components/shared/ThemeProvider";
import { toast } from "sonner";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

/**
 * Shared identical sidebar navigation for HR TADA Coordinator & Client Authoriser:
 * (Employee Master, Fuel Verification, Distance Verify, Audit Reports removed as requested)
 */
function buildCoordinatorNav(basePath: "/hr" | "/client-authoriser"): NavItem[] {
  return [
    { label: "Dashboard", href: basePath, icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: "All TADA Claims", href: `${basePath}/claims`, icon: <Database className="h-4 w-4" /> },
    { label: "Missing Docs", href: `${basePath}/missing-docs`, icon: <FileWarning className="h-4 w-4" /> },
    { label: "Duplicate Claims", href: `${basePath}/duplicates`, icon: <CopyCheck className="h-4 w-4" /> },
    { label: "Claim Batches", href: `${basePath}/batches`, icon: <Layers className="h-4 w-4" /> },
    { label: "PDF / Excel Packs", href: `${basePath}/exports`, icon: <FileSpreadsheet className="h-4 w-4" /> },
    { label: "Invoice Tracking", href: `${basePath}/invoices`, icon: <Receipt className="h-4 w-4" /> },
  ];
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
  HR_TADA_COORDINATOR: buildCoordinatorNav("/hr"),
  CLIENT_AUTHORISER: buildCoordinatorNav("/client-authoriser"),
  FINANCE: [
    { label: "Finance Overview", href: "/finance", icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: "Invoice Requests", href: "/finance/invoices", icon: <Receipt className="h-4 w-4" /> },
    { label: "Payments & Closure", href: "/finance/payments", icon: <CheckSquare className="h-4 w-4" /> },
  ],
  // App Administrator (NOT HR Admin): owns user/employee creation, workflow assignment, policies, cycles, app audit & settings
  ADMIN: [
    { label: "App Admin Overview", href: "/admin", icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: "User & Role Access", href: "/admin/users", icon: <Users className="h-4 w-4" /> },
    { label: "Employees & Vehicles", href: "/admin/masters", icon: <Car className="h-4 w-4" /> },
    { label: "Workflow Assignment", href: "/admin/workflows", icon: <GitBranch className="h-4 w-4" /> },
    { label: "Claim Cycles", href: "/admin/cycles", icon: <CalendarClock className="h-4 w-4" /> },
    { label: "Allowance Policies", href: "/admin/policies", icon: <SlidersHorizontal className="h-4 w-4" /> },
    { label: "App Audit Logs", href: "/admin/audit", icon: <ScrollText className="h-4 w-4" /> },
    { label: "App Settings", href: "/admin/settings", icon: <Settings className="h-4 w-4" /> },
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
  const [collapsed, setCollapsed] = useState(false);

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

  const renderSidebar = (isCompact: boolean) => (
    <div className="flex h-full flex-col bg-[#080a18]/95 border-r border-violet-500/15 backdrop-blur-xl">
      {/* Brand Header with New Sharp TripTally Logo */}
      <div className="px-3.5 py-3.5 border-b border-violet-500/15 flex items-center justify-between gap-2">
        <Link href={navItems[0]?.href || "/"} className="min-w-0">
          <TripTallyLogo
            size={36}
            showWordmark={!isCompact}
            subtitle={isCompact ? undefined : ROLE_LABELS[role]}
          />
        </Link>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          title={isCompact ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden lg:inline-flex rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-white/5 transition shrink-0"
        >
          {isCompact ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Role-Filtered Navigation */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3.5 space-y-1">
        {navItems.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== navItems[0]?.href && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              title={item.label}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                isCompact && "justify-center px-2",
                active
                  ? "bg-gradient-to-r from-violet-600/85 to-indigo-600/60 text-white border border-violet-400/35 shadow-glow-sm"
                  : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
              )}
            >
              <span className={cn("shrink-0", active ? "text-cyan-200" : "text-slate-400")}>
                {item.icon}
              </span>
              {!isCompact && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Profile Details (moved from top-right!) + Operational Status + Sign Out */}
      <div className="p-2.5 border-t border-violet-500/15 space-y-2">
        {/* User Profile Card right above Sign Out */}
        <div
          className={cn(
            "rounded-xl bg-[#0d1127] border border-violet-500/20 p-2.5 flex items-center gap-2.5",
            isCompact && "justify-center p-2"
          )}
        >
          <div className="h-9 w-9 shrink-0 rounded-full bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center text-sm font-bold text-white shadow-glow-sm">
            {(user?.name || "T").charAt(0).toUpperCase()}
          </div>
          {!isCompact && (
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">
                {user?.name || "Loading..."}
              </p>
              <p className="text-[11px] font-mono text-slate-400 truncate">
                {user?.mobile || ""}
              </p>
              <p className="text-[10px] text-emerald-400 flex items-center gap-1 mt-0.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {ROLE_LABELS[role]}
              </p>
            </div>
          )}
        </div>

        {/* Password & Sign Out Buttons */}
        <div className={cn("flex items-center gap-1.5", isCompact && "flex-col")}>
          <Link
            href="/reset-password"
            title="Change Password"
            className="flex-1 w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-xs text-slate-300 hover:bg-white/10 hover:text-white transition"
          >
            <KeyRound className="h-3.5 w-3.5 shrink-0" />
            {!isCompact && <span>Password</span>}
          </Link>
          <button
            onClick={handleLogout}
            title="Sign Out"
            className="flex-1 w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-2.5 py-2 text-xs text-rose-300 hover:bg-rose-500/20 transition"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            {!isCompact && <span>Sign Out</span>}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#050611] relative flex">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-80 cosmic-orb-top z-0" />

      {/* Desktop Sidebar (slimmer & collapsible so tables never get cramped) */}
      <aside
        className={cn(
          "hidden lg:block shrink-0 sticky top-0 h-screen z-20 transition-all duration-200",
          collapsed ? "w-[74px]" : "w-56"
        )}
      >
        {renderSidebar(collapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 max-w-[82vw] h-full relative z-10">{renderSidebar(false)}</div>
          <div
            className="flex-1 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <button
            onClick={() => setMobileOpen(false)}
            className="fixed top-4 right-4 z-20 rounded-full bg-[#10132a] p-2 text-white border border-violet-500/30"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 relative z-10 flex flex-col">
        {/* Clean Top Header Bar (Theme Switcher + Role Pill; Profile moved to bottom-left!) */}
        <header className="sticky top-0 z-20 border-b border-violet-500/15 bg-[#070917]/85 backdrop-blur-xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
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

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggle />
            <div className="hidden sm:flex items-center gap-2 rounded-full border border-violet-500/20 bg-white/[0.03] px-3 py-1.5 text-xs text-slate-300">
              <Bell className="h-3.5 w-3.5 text-violet-400" />
              <span>{ROLE_LABELS[role]}</span>
            </div>
          </div>
        </header>

        {/* Responsive Main Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
