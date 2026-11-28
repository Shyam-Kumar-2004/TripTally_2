"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, Input, Select } from "@/components/ui/primitives";
import { GitBranch, Save, ArrowRight, UserPlus } from "lucide-react";
import { toast } from "sonner";

interface SimpleUser {
  id: string;
  name: string;
  mobile: string;
}

interface EmpWorkflowRow {
  id: string;
  employeeId: string;
  name: string;
  clientDivision: string;
  verifierId: string | null;
  hrCoordinatorId: string | null;
  clientAuthoriserId: string | null;
}

export default function AdminWorkflowsPage() {
  const [employees, setEmployees] = useState<EmpWorkflowRow[]>([]);
  const [verifiers, setVerifiers] = useState<SimpleUser[]>([]);
  const [hrList, setHrList] = useState<SimpleUser[]>([]);
  const [clientAuthList, setClientAuthList] = useState<SimpleUser[]>([]);
  const [drafts, setDrafts] = useState<
    Record<string, { verifierId: string; hrCoordinatorId: string; clientAuthoriserId: string }>
  >({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [newEmpId, setNewEmpId] = useState("");
  const [newName, setNewName] = useState("");
  const [newMobile, setNewMobile] = useState("");
  const [newClient, setNewClient] = useState("Infosys");
  const [creatingEmp, setCreatingEmp] = useState(false);

  async function handleCreateEmployee(e: React.FormEvent) {
    e.preventDefault();
    setCreatingEmp(true);
    try {
      const res = await fetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId: newEmpId,
          name: newName,
          mobile: newMobile,
          clientDivision: newClient,
          verifierId: verifiers[0]?.id || "",
          hrCoordinatorId: hrList[0]?.id || "",
          clientAuthoriserId: clientAuthList[0]?.id || "",
        }),
      });
      const d = await res.json();
      if (!res.ok) toast.error(d.error || "Failed to create employee");
      else {
        toast.success(`Created employee ${newEmpId} (default pw: TripTally@123)`);
        setNewEmpId("");
        setNewName("");
        setNewMobile("");
        load();
      }
    } finally {
      setCreatingEmp(false);
    }
  }

  async function load() {
    const res = await fetch("/api/employees");
    if (res.ok) {
      const d = await res.json();
      const emps: EmpWorkflowRow[] = d.employees || [];
      setEmployees(emps);
      setVerifiers(d.verifiers || []);
      setHrList(d.hrCoordinators || []);
      setClientAuthList(d.clientAuthorisers || []);

      const initDrafts: Record<
        string,
        { verifierId: string; hrCoordinatorId: string; clientAuthoriserId: string }
      > = {};
      for (const e of emps) {
        initDrafts[e.id] = {
          verifierId: e.verifierId || "",
          hrCoordinatorId: e.hrCoordinatorId || d.hrCoordinators?.[0]?.id || "",
          clientAuthoriserId: e.clientAuthoriserId || d.clientAuthorisers?.[0]?.id || "",
        };
      }
      setDrafts(initDrafts);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function saveWorkflow(emp: EmpWorkflowRow) {
    const row = drafts[emp.id];
    if (!row) return;
    setSavingId(emp.id);
    try {
      const res = await fetch("/api/employees", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: emp.id,
          verifierId: row.verifierId,
          hrCoordinatorId: row.hrCoordinatorId,
          clientAuthoriserId: row.clientAuthoriserId,
        }),
      });
      if (res.ok) {
        toast.success(`Workflow updated for ${emp.name} (${emp.employeeId})`);
        load();
      } else {
        toast.error("Failed to save workflow assignment");
      }
    } finally {
      setSavingId(null);
    }
  }

  return (
    <AppShell
      role="ADMIN"
      title="Workflow Assignment Matrix"
      subtitle="Assign and govern the end-to-end approval chain for every employee: Employee → Verifier (L1) → HR TADA (L2) → Client Authoriser (L3)."
    >
      <div className="space-y-6">
        {/* Visual Pipeline Legend */}
        <Card className="border-violet-400/25 flex flex-wrap items-center justify-center gap-3 text-xs font-semibold">
          <span className="rounded-xl bg-sky-500/15 border border-sky-400/35 px-3 py-1.5 text-sky-300">
            1. Employee Submits
          </span>
          <ArrowRight className="h-4 w-4 text-slate-500" />
          <span className="rounded-xl bg-indigo-500/15 border border-indigo-400/35 px-3 py-1.5 text-indigo-300">
            2. Verifier (Level 1)
          </span>
          <ArrowRight className="h-4 w-4 text-slate-500" />
          <span className="rounded-xl bg-violet-500/15 border border-violet-400/35 px-3 py-1.5 text-violet-300">
            3. HR TADA Coordinator (Level 2)
          </span>
          <ArrowRight className="h-4 w-4 text-slate-500" />
          <span className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-3 py-1.5 text-emerald-300">
            4. Client Authoriser (Level 3)
          </span>
        </Card>

        <Card className="space-y-3">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-violet-400" /> Provision New Employee
          </h3>
          <form onSubmit={handleCreateEmployee} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <Input
              placeholder="EMP004"
              value={newEmpId}
              onChange={(e) => setNewEmpId(e.target.value.toUpperCase())}
              required
            />
            <Input
              placeholder="Full Name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
            />
            <Input
              placeholder="10-Digit Mobile"
              maxLength={10}
              value={newMobile}
              onChange={(e) => setNewMobile(e.target.value.replace(/\D/g, ""))}
              required
            />
            <Input
              placeholder="Client / Division"
              value={newClient}
              onChange={(e) => setNewClient(e.target.value)}
              required
            />
            <Button type="submit" loading={creatingEmp}>
              Create Employee
            </Button>
          </form>
        </Card>

        <Card className="space-y-4">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-cyan-300" /> Per-Employee Workflow Routing
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-2.5 pr-4">Employee</th>
                  <th className="py-2.5 pr-4">Level 1: Verifier</th>
                  <th className="py-2.5 pr-4">Level 2: HR TADA</th>
                  <th className="py-2.5 pr-4">Level 3: Client Authoriser</th>
                  <th className="py-2.5 text-right">Save</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {employees.map((emp) => {
                  const d = drafts[emp.id] || {
                    verifierId: "",
                    hrCoordinatorId: "",
                    clientAuthoriserId: "",
                  };
                  return (
                    <tr key={emp.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 pr-4">
                        <p className="text-xs font-semibold text-white">
                          {emp.name}{" "}
                          <span className="font-mono text-cyan-300">({emp.employeeId})</span>
                        </p>
                        <p className="text-[11px] text-slate-400">{emp.clientDivision}</p>
                      </td>
                      <td className="py-3 pr-4">
                        <Select
                          value={d.verifierId}
                          onChange={(e) =>
                            setDrafts((p) => ({
                              ...p,
                              [emp.id]: { ...d, verifierId: e.target.value },
                            }))
                          }
                          className="py-1.5 text-xs min-w-[160px]"
                        >
                          <option value="">Unassigned</option>
                          {verifiers.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.name}
                            </option>
                          ))}
                        </Select>
                      </td>
                      <td className="py-3 pr-4">
                        <Select
                          value={d.hrCoordinatorId}
                          onChange={(e) =>
                            setDrafts((p) => ({
                              ...p,
                              [emp.id]: { ...d, hrCoordinatorId: e.target.value },
                            }))
                          }
                          className="py-1.5 text-xs min-w-[160px]"
                        >
                          <option value="">Default HR Queue</option>
                          {hrList.map((h) => (
                            <option key={h.id} value={h.id}>
                              {h.name}
                            </option>
                          ))}
                        </Select>
                      </td>
                      <td className="py-3 pr-4">
                        <Select
                          value={d.clientAuthoriserId}
                          onChange={(e) =>
                            setDrafts((p) => ({
                              ...p,
                              [emp.id]: { ...d, clientAuthoriserId: e.target.value },
                            }))
                          }
                          className="py-1.5 text-xs min-w-[160px]"
                        >
                          <option value="">Default Client Queue</option>
                          {clientAuthList.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </Select>
                      </td>
                      <td className="py-3 text-right">
                        <Button
                          size="sm"
                          loading={savingId === emp.id}
                          onClick={() => saveWorkflow(emp)}
                        >
                          <Save className="h-3.5 w-3.5" /> Save
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
