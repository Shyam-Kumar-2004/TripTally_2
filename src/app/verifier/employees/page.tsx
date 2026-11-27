"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/primitives";
import { Users, Car } from "lucide-react";

interface AssignedEmp {
  id: string;
  employeeId: string;
  name: string;
  mobile: string;
  clientDivision: string;
  grade: string;
  vehicles: { id: string; vehicleNumber: string; type: string }[];
  _count: { claims: number };
}

export default function VerifierEmployeesPage() {
  const [employees, setEmployees] = useState<AssignedEmp[]>([]);

  useEffect(() => {
    fetch("/api/employees")
      .then((r) => (r.ok ? r.json() : { employees: [] }))
      .then((d) => setEmployees(d.employees || []));
  }, []);

  return (
    <AppShell
      role="VERIFIER"
      title="Assigned Employees"
      subtitle="Employees mapped to you for Level 1 TADA verification."
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {employees.map((e) => (
          <Card key={e.id} hover className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-violet-500/20 border border-violet-400/30 flex items-center justify-center text-violet-300">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">{e.name}</h3>
                  <p className="text-xs text-cyan-300 font-mono">{e.employeeId}</p>
                </div>
              </div>
              <span className="rounded-full bg-violet-500/15 border border-violet-400/30 px-2.5 py-0.5 text-xs text-violet-200">
                {e._count.claims} claims
              </span>
            </div>
            <div className="text-xs text-slate-400 space-y-1 pt-2 border-t border-white/10">
              <p>Client / Division: <strong className="text-slate-200">{e.clientDivision}</strong></p>
              <p>Mobile: <span className="font-mono text-slate-300">{e.mobile}</span></p>
              <p className="flex items-center gap-1.5">
                <Car className="h-3.5 w-3.5 text-cyan-400" />
                {e.vehicles.length > 0
                  ? e.vehicles.map((v) => `${v.vehicleNumber} (${v.type})`).join(", ")
                  : "No registered vehicle"}
              </p>
            </div>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
