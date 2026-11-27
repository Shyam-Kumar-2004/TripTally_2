"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, Input, Select } from "@/components/ui/primitives";
import { StatusBadge, FlagBadge } from "@/components/claims/StatusBadge";
import { ClaimDetailModal } from "@/components/claims/ClaimDetailDrawer";
import { ClaimListItem } from "@/types";
import { CLAIM_STATUS_LABELS } from "@/lib/constants";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Search, Eye, ShieldCheck } from "lucide-react";

export default function HrAllClaimsPage() {
  const [claims, setClaims] = useState<ClaimListItem[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [clientFilter, setClientFilter] = useState("ALL");
  const [selected, setSelected] = useState<ClaimListItem | null>(null);

  async function load() {
    const res = await fetch("/api/claims");
    if (res.ok) setClaims((await res.json()).claims || []);
  }

  useEffect(() => {
    load();
  }, []);

  const clients = Array.from(new Set(claims.map((c) => c.employee.clientDivision)));

  const filtered = claims.filter((c) => {
    if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
    if (clientFilter !== "ALL" && c.employee.clientDivision !== clientFilter) return false;
    const q = search.toLowerCase();
    return (
      !q ||
      c.claimRef.toLowerCase().includes(q) ||
      c.employee.name.toLowerCase().includes(q) ||
      c.employee.employeeId.toLowerCase().includes(q) ||
      c.purpose.toLowerCase().includes(q)
    );
  });

  return (
    <AppShell
      role="HR_TADA_COORDINATOR"
      title="All Saved TADA Claims"
      subtitle="Permanent HR archive of every claim submitted by each and every user across all cycles and statuses."
    >
      <div className="space-y-5">
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative min-w-[220px] flex-1 max-w-sm">
              <Search className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Search ref, employee, ID, purpose..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="w-44">
              <Select value={clientFilter} onChange={(e) => setClientFilter(e.target.value)}>
                <option value="ALL">All Clients</option>
                {clients.map((cl) => (
                  <option key={cl} value={cl}>
                    {cl}
                  </option>
                ))}
              </Select>
            </div>
            <div className="w-52">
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
            {filtered.length} Claim(s) ·{" "}
            {formatCurrency(filtered.reduce((s, c) => s + c.totalAmount, 0))}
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
                  <th className="py-2.5 pr-4">Flags</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Action</th>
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
                      {c.flags.length === 0 ? (
                        <span className="text-xs text-emerald-400">Clean</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {c.flags.slice(0, 2).map((f) => (
                            <FlagBadge
                              key={f.id}
                              flagType={f.flagType}
                              severity={f.severity}
                              resolved={Boolean(f.resolvedAt)}
                            />
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="py-3 text-right">
                      <Button size="sm" variant="secondary" onClick={() => setSelected(c)}>
                        <Eye className="h-3.5 w-3.5" /> Inspect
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
          canApproveRole="HR_TADA_COORDINATOR"
          canResolveFlags
          canEditOcr
        />
      )}
    </AppShell>
  );
}
