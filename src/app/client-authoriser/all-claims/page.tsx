"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, Input, Select } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/claims/StatusBadge";
import { ClaimDetailModal } from "@/components/claims/ClaimDetailDrawer";
import { ClaimListItem } from "@/types";
import { CLAIM_STATUS_LABELS } from "@/lib/constants";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Search, Eye, ShieldCheck } from "lucide-react";

/**
 * ★ Persistent Saved Vault of ALL claims submitted by EVERY user (all statuses)
 * retained permanently for Client Authoriser visibility & audit.
 */
export default function ClientAuthoriserAllClaimsPage() {
  const [claims, setClaims] = useState<ClaimListItem[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selected, setSelected] = useState<ClaimListItem | null>(null);

  async function load() {
    const res = await fetch("/api/claims");
    if (res.ok) setClaims((await res.json()).claims || []);
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = claims.filter((c) => {
    if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
    const q = search.toLowerCase();
    return (
      !q ||
      c.claimRef.toLowerCase().includes(q) ||
      c.employee.name.toLowerCase().includes(q) ||
      c.employee.employeeId.toLowerCase().includes(q) ||
      c.employee.clientDivision.toLowerCase().includes(q)
    );
  });

  return (
    <AppShell
      role="CLIENT_AUTHORISER"
      title="All Saved User Claims"
      subtitle="Complete permanent record of every claim submitted by every user across all statuses."
    >
      <div className="space-y-5">
        <Card className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Search ref, employee, client..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="w-56">
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="ALL">All Statuses</option>
                {Object.entries(CLAIM_STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
            {filtered.length} Saved Record(s)
          </span>
        </Card>

        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-2.5 pr-4">Claim Ref</th>
                  <th className="py-2.5 pr-4">Employee</th>
                  <th className="py-2.5 pr-4">Client / Cycle</th>
                  <th className="py-2.5 pr-4">Travel Date</th>
                  <th className="py-2.5 pr-4">Amount</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-white/[0.03]">
                    <td className="py-3 pr-4 font-mono text-xs text-cyan-300 font-semibold">
                      {c.claimRef}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="text-xs font-medium text-white">{c.employee.name}</p>
                      <p className="text-[11px] text-slate-400">{c.employee.employeeId}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-300">
                      {c.employee.clientDivision} · {c.cycle.name}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-300 whitespace-nowrap">
                      {formatDate(c.travelDate)}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-white whitespace-nowrap">
                      {formatCurrency(c.totalAmount)}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="py-3 text-right">
                      <Button size="sm" variant="secondary" onClick={() => setSelected(c)}>
                        <Eye className="h-3.5 w-3.5" /> View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {selected && (
        <ClaimDetailModal
          claim={selected}
          onClose={() => setSelected(null)}
          onUpdated={load}
          canApproveRole="CLIENT_AUTHORISER"
          canResolveFlags
        />
      )}
    </AppShell>
  );
}
