"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { Card, KpiCard, Button } from "@/components/ui/primitives";
import { Users, CalendarClock, SlidersHorizontal, ShieldCheck, ArrowRight } from "lucide-react";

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
      title="Administrator Control Panel"
      subtitle="Manage users, role assignments, employee & vehicle masters, claim cut-off cycles, allowance policies, and security controls."
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard title="System Users" value={counts.users} subtitle="Across 6 roles" icon={<Users className="h-5 w-5" />} accent="violet" />
          <KpiCard title="Employees Mapped" value={counts.employees} subtitle="With verifier & client" icon={<ShieldCheck className="h-5 w-5" />} accent="cyan" />
          <KpiCard title="Claim Cycles" value={counts.cycles} subtitle="10th & 25th cut-offs" icon={<CalendarClock className="h-5 w-5" />} accent="emerald" />
          <KpiCard title="Allowance Rules" value={counts.rules} subtitle="Active policy caps" icon={<SlidersHorizontal className="h-5 w-5" />} accent="amber" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { title: "User & Role Management", desc: "Create users, assign roles, unlock locked accounts, or reset passwords.", href: "/admin/users" },
            { title: "Claim Cycles (10th / 25th)", desc: "Open or close cut-off cycles and configure late-submission FLAG/BLOCK rules.", href: "/admin/cycles" },
            { title: "Allowance Policies & Settings", desc: "Configure Bike/Car/Transit rates, daily allowances, limits & rejection helper.", href: "/admin/policies" },
          ].map((card) => (
            <Card key={card.title} hover className="flex flex-col justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-white">{card.title}</h3>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{card.desc}</p>
              </div>
              <Link href={card.href}>
                <Button variant="secondary" size="sm">
                  Open Module <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
