"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { Card, KpiCard, Button } from "@/components/ui/primitives";
import {
  Users,
  CalendarClock,
  SlidersHorizontal,
  GitBranch,
  ArrowRight,
  ShieldAlert,
} from "lucide-react";

export default function AdminOverviewPage() {
  const [counts, setCounts] = useState({ users: 0, employees: 0, cycles: 0, rules: 0 });

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/users").then((r) => (r.ok ? r.json() : { users: [] })),
      fetch("/api/employees").then((r) => (r.ok ? r.json() : { employees: [] })),
      fetch("/api/cycles").then((r) => (r.ok ? r.json() : { cycles: [] })),
      fetch("/api/admin/rules").then((r) => (r.ok ? r.json() : { rules: [] })),
    ]).then(([u, e, c, r]) => {
      setCounts({
        users: u.users?.length || 0,
        employees: e.employees?.length || 0,
        cycles: c.cycles?.length || 0,
        rules: r.rules?.length || 0,
      });
    });
  }, []);

  return (
    <AppShell
      role="ADMIN"
      title="Application Administrator Control Center"
      subtitle="Full app governance: create users & employees, assign approval workflows, configure cycles & policies, and inspect app audit logs."
    >
      <div className="space-y-6">
        {/* Role Boundary Banner: App Admin != HR Admin */}
        <Card className="border-violet-400/30 bg-violet-500/[0.07] flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-cyan-300 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-300 leading-relaxed">
            <strong className="text-white">App Administrator Scope (Not HR Admin):</strong> You have
            full application control to create employees, manage user roles, assign the{" "}
            <span className="text-cyan-300 font-semibold">
              Employee → Verifier (L1) → HR TADA (L2) → Client Authoriser (L3)
            </span>{" "}
            workflow chain, manage allowance policies &amp; claim cycles, and audit system security.
            Operational TADA claim approvals, batch freezing, and client invoice sharing are
            strictly separated to Verifier, HR TADA Coordinator, Client Authoriser, and Finance.
          </div>
        </Card>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            title="App Users"
            value={counts.users}
            subtitle="Across 6 platform roles"
            icon={<Users className="h-5 w-5" />}
            accent="violet"
          />
          <KpiCard
            title="Employees & Workflows"
            value={counts.employees}
            subtitle="Mapped L1 → L2 → L3"
            icon={<GitBranch className="h-5 w-5" />}
            accent="cyan"
          />
          <KpiCard
            title="Claim Cycles"
            value={counts.cycles}
            subtitle="Cut-off windows"
            icon={<CalendarClock className="h-5 w-5" />}
            accent="emerald"
          />
          <KpiCard
            title="Allowance Policies"
            value={counts.rules}
            subtitle="Create, edit & delete"
            icon={<SlidersHorizontal className="h-5 w-5" />}
            accent="amber"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              title: "Workflow Assignment Matrix",
              desc: "Assign Verifier (L1), HR Coordinator (L2), and Client Authoriser (L3) for every employee.",
              href: "/admin/workflows",
            },
            {
              title: "Create Employees & Vehicles",
              desc: "Provision new employee accounts, assign divisions, and map registered vehicles.",
              href: "/admin/masters",
            },
            {
              title: "User & Role Access Control",
              desc: "Create login accounts, change roles, unlock accounts, or reset passwords.",
              href: "/admin/users",
            },
            {
              title: "Allowance Policies (CRUD + Delete)",
              desc: "Add new travel mode rates/limits or delete obsolete policies.",
              href: "/admin/policies",
            },
            {
              title: "Claim Cycles (10th / 25th)",
              desc: "Open/close monthly cycles and configure late-submission rules.",
              href: "/admin/cycles",
            },
            {
              title: "App Audit & Security Logs",
              desc: "Inspect immutable platform activity logs and export compliance archives.",
              href: "/admin/audit",
            },
          ].map((card) => (
            <Card key={card.title} hover className="flex flex-col justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-white">{card.title}</h3>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{card.desc}</p>
              </div>
              <Link href={card.href}>
                <Button variant="secondary" size="sm">
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
