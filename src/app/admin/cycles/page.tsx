"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, Input, Select } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/claims/StatusBadge";
import { formatDate } from "@/lib/utils";
import { CalendarClock, Trash2, Clock } from "lucide-react";
import { toast } from "sonner";

interface CycleRow {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  cutOffDate: string;
  lateSubmissionRule: string;
  autoSchedule: boolean;
  status: string;
  _count: { claims: number; batches: number };
}

export default function AdminCyclesPage() {
  const [cycles, setCycles] = useState<CycleRow[]>([]);
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 10 * 86400_000).toISOString().slice(0, 10)
  );
  const [lateRule, setLateRule] = useState("FLAG");
  const [autoSchedule, setAutoSchedule] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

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
        autoSchedule,
      }),
    });
    const d = await res.json();
    if (!res.ok) toast.error(d.error || "Failed");
    else {
      toast.success(
        `Cycle "${name}" created (${d.cycle.status}) — auto-starts & auto-ends on configured dates!`
      );
      setName("");
      load();
    }
  }

  async function toggleStatus(c: CycleRow) {
    const nextStatus = c.status === "OPEN" ? "CLOSED" : "OPEN";
    const res = await fetch("/api/cycles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: c.id, status: nextStatus, autoSchedule: false }),
    });
    if (res.ok) {
      toast.success(`Cycle "${c.name}" manually set to ${nextStatus}`);
      load();
    }
  }

  async function toggleAutoSchedule(c: CycleRow) {
    const res = await fetch("/api/cycles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: c.id, autoSchedule: !c.autoSchedule }),
    });
    if (res.ok) {
      toast.success(
        !c.autoSchedule
          ? `Auto-schedule enabled for "${c.name}"`
          : `Auto-schedule paused for "${c.name}"`
      );
      load();
    }
  }

  async function handleDelete(c: CycleRow) {
    if (!confirm(`Delete claim cycle "${c.name}"? This cannot be undone.`)) return;
    setDeletingId(c.id);
    try {
      const res = await fetch(`/api/cycles?id=${encodeURIComponent(c.id)}`, {
        method: "DELETE",
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) toast.error(d.error || "Could not delete cycle");
      else {
        toast.success(`Deleted cycle "${c.name}"`);
        load();
      }
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <AppShell
      role="ADMIN"
      title="Claim Cycle Configuration"
      subtitle="Each cycle automatically starts on its Start Date and automatically closes after its End Date. Delete unused cycles anytime."
    >
      <div className="space-y-6">
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-violet-400" /> Create Auto-Scheduled Claim Cycle
            </h3>
            <label className="inline-flex items-center gap-2 text-xs text-cyan-300 cursor-pointer">
              <input
                type="checkbox"
                checked={autoSchedule}
                onChange={(e) => setAutoSchedule(e.target.checked)}
                className="accent-violet-500 h-4 w-4 rounded"
              />
              Auto-Start &amp; Auto-End on Dates
            </label>
          </div>
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <Input
              placeholder="e.g. Jan 2027 - Cycle 1"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              required
            />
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
                  <th className="py-2 pr-4">Start → End Dates</th>
                  <th className="py-2 pr-4">Schedule Mode</th>
                  <th className="py-2 pr-4">Claims / Batches</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {cycles.map((c) => (
                  <tr key={c.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-4 font-semibold text-white">{c.name}</td>
                    <td className="py-3 pr-4 text-xs text-slate-300 whitespace-nowrap">
                      {formatDate(c.startDate)} → {formatDate(c.endDate)}
                    </td>
                    <td className="py-3 pr-4">
                      <button
                        type="button"
                        onClick={() => toggleAutoSchedule(c)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
                          c.autoSchedule
                            ? "border-cyan-400/35 bg-cyan-500/10 text-cyan-300"
                            : "border-white/15 bg-white/5 text-slate-400"
                        }`}
                      >
                        <Clock className="h-3 w-3" />
                        {c.autoSchedule ? "Auto Date Sync" : "Manual Override"}
                      </button>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-300 whitespace-nowrap">
                      {c._count.claims} claims · {c._count.batches} batches
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="py-3 text-right whitespace-nowrap space-x-1.5">
                      <Button
                        size="sm"
                        variant={c.status === "OPEN" ? "secondary" : "success"}
                        onClick={() => toggleStatus(c)}
                      >
                        {c.status === "OPEN" ? "Close" : "Open"}
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        loading={deletingId === c.id}
                        onClick={() => handleDelete(c)}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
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
