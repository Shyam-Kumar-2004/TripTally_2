"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, Input, Select } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/claims/StatusBadge";
import { formatDate } from "@/lib/utils";
import { CalendarClock } from "lucide-react";
import { toast } from "sonner";

interface CycleRow {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  cutOffDate: string;
  lateSubmissionRule: string;
  status: string;
  _count: { claims: number; batches: number };
}

export default function AdminCyclesPage() {
  const [cycles, setCycles] = useState<CycleRow[]>([]);
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState("2027-01-01");
  const [endDate, setEndDate] = useState("2027-01-10");
  const [lateRule, setLateRule] = useState("FLAG");

  async function load() {
    const res = await fetch("/api/cycles");
    if (res.ok) setCycles((await res.json()).cycles || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/cycles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        startDate,
        endDate,
        cutOffDate: endDate,
        lateSubmissionRule: lateRule,
      }),
    });
    const d = await res.json();
    if (!res.ok) toast.error(d.error || "Failed");
    else {
      toast.success(`Cycle "${name}" created!`);
      setName("");
      load();
    }
  }

  async function toggleStatus(c: CycleRow) {
    const nextStatus = c.status === "OPEN" ? "CLOSED" : "OPEN";
    const res = await fetch("/api/cycles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: c.id, status: nextStatus }),
    });
    if (res.ok) {
      toast.success(`Cycle "${c.name}" marked ${nextStatus}`);
      load();
    }
  }

  return (
    <AppShell
      role="ADMIN"
      title="Claim Cycle Configuration"
      subtitle="Configure two monthly cut-off cycles (default 10th and 25th), late-submission policies, and cycle closure."
    >
      <div className="space-y-6">
        <Card>
          <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
            <CalendarClock className="h-4 w-4 text-violet-400" /> Create Claim Cycle
          </h3>
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <Input placeholder="e.g. Jan 2027 - Cycle 1" value={name} onChange={(e) => setName(e.target.value)} required />
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
            <Select value={lateRule} onChange={(e) => setLateRule(e.target.value)}>
              <option value="FLAG">Late Claims: Flag for Review</option>
              <option value="BLOCK">Late Claims: Block Submission</option>
            </Select>
            <Button type="submit">Create Cycle</Button>
          </form>
        </Card>

        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-2 pr-4">Cycle Name</th>
                  <th className="py-2 pr-4">Window</th>
                  <th className="py-2 pr-4">Late Rule</th>
                  <th className="py-2 pr-4">Claims / Batches</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {cycles.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 pr-4 font-semibold text-white">{c.name}</td>
                    <td className="py-3 pr-4 text-xs text-slate-300">
                      {formatDate(c.startDate)} → {formatDate(c.endDate)}
                    </td>
                    <td className="py-3 pr-4 text-xs text-cyan-300 font-mono">
                      {c.lateSubmissionRule}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-300">
                      {c._count.claims} claims · {c._count.batches} batches
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="py-3 text-right">
                      <Button
                        size="sm"
                        variant={c.status === "OPEN" ? "danger" : "success"}
                        onClick={() => toggleStatus(c)}
                      >
                        {c.status === "OPEN" ? "Close Cycle" : "Reopen Cycle"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
