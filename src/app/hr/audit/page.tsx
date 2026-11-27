"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Card, Input } from "@/components/ui/primitives";
import { formatDateTime } from "@/lib/utils";
import { Search, Download } from "lucide-react";

interface AuditRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  previousValueJson: string | null;
  newValueJson: string | null;
  ipAddress: string | null;
  createdAt: string;
  user?: { name: string; role: string; mobile: string } | null;
}

export default function HrAuditReportsPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [search, setSearch] = useState("");

  async function load(q = "") {
    const res = await fetch(`/api/reports/audit?search=${encodeURIComponent(q)}`);
    if (res.ok) setLogs((await res.json()).logs || []);
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <AppShell
      role="HR_TADA_COORDINATOR"
      title="Audit Trail & Compliance Export"
      subtitle="Immutable record of logins, claim CRUD, OCR edits, approvals, batch freezes, invoices, and payments."
    >
      <div className="space-y-5">
        <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Filter audit logs by action, user, entity..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                load(e.target.value);
              }}
              className="pl-9"
            />
          </div>
          <a
            href="/api/reports/audit?export=json"
            className="cosmic-btn rounded-xl px-4 py-2.5 text-xs font-semibold text-white inline-flex items-center gap-2"
          >
            <Download className="h-4 w-4" /> Export Full Audit Archive (JSON)
          </a>
        </Card>

        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="py-2.5 pr-4">Timestamp</th>
                  <th className="py-2.5 pr-4">Actor</th>
                  <th className="py-2.5 pr-4">Action</th>
                  <th className="py-2.5 pr-4">Entity</th>
                  <th className="py-2.5 pr-4">Details</th>
                  <th className="py-2.5">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {logs.map((l) => (
                  <tr key={l.id} className="hover:bg-white/[0.03]">
                    <td className="py-3 pr-4 text-slate-400 whitespace-nowrap">
                      {formatDateTime(l.createdAt)}
                    </td>
                    <td className="py-3 pr-4 text-white whitespace-nowrap">
                      {l.user ? `${l.user.name} (${l.user.role})` : "System"}
                    </td>
                    <td className="py-3 pr-4 font-mono text-cyan-300 font-semibold">
                      {l.action}
                    </td>
                    <td className="py-3 pr-4 text-slate-300">
                      {l.entityType} · <span className="font-mono text-slate-500">{l.entityId.slice(0, 10)}</span>
                    </td>
                    <td className="py-3 pr-4 font-mono text-[11px] text-slate-400 max-w-xs truncate">
                      {l.newValueJson || "—"}
                    </td>
                    <td className="py-3 font-mono text-slate-500">{l.ipAddress || "—"}</td>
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
