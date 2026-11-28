"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, Input, KpiCard } from "@/components/ui/primitives";
import { StatusBadge, FlagBadge } from "@/components/claims/StatusBadge";
import { ClaimDetailModal } from "@/components/claims/ClaimDetailDrawer";
import { ClaimListItem } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Users,
  Search,
  Eye,
  MessageSquare,
} from "lucide-react";

export default function VerifierDashboardPage() {
  const [claims, setClaims] = useState<ClaimListItem[]>([]);
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<"PENDING" | "ALL">("PENDING");
  const [selected, setSelected] = useState<ClaimListItem | null>(null);
  const [modalTab, setModalTab] = useState<"details" | "messages">("details");
  const [helperEnabled, setHelperEnabled] = useState(false);

  async function load() {
    const [cRes, sRes] = await Promise.all([
      fetch("/api/claims"),
      fetch("/api/admin/settings"),
    ]);
    if (cRes.ok) setClaims((await cRes.json()).claims || []);
    if (sRes.ok) {
      const s = (await sRes.json()).settings || {};
      setHelperEnabled(s.rejection_helper_enabled === "true");
    }
  }

  useEffect(() => {
    load();
  }, []);

  const pendingQueue = claims.filter((c) => c.status === "SUBMITTED");
  const verifiedCount = claims.filter((c) =>
    ["VERIFIER_APPROVED", "CLIENT_APPROVED", "HR_APPROVED", "BATCH_INCLUDED", "INVOICED", "PAID"].includes(
      c.status
    )
  ).length;
  const openFlags = claims.reduce(
    (sum, c) => sum + c.flags.filter((f) => !f.resolvedAt).length,
    0
  );
  const assignedEmployees = new Set(claims.map((c) => c.employee.employeeId)).size;

  const displayed = claims.filter((c) => {
    if (filterMode === "PENDING" && c.status !== "SUBMITTED") return false;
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
      role="VERIFIER"
      title="Verifier Dashboard (Level 1)"
      subtitle="Inspect assigned employees' bills inline, message submitters on clarifications, and route approved claims to HR TADA Coordinator (Level 2)."
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            title="Pending L1 Review"
            value={pendingQueue.length}
            subtitle={formatCurrency(pendingQueue.reduce((s, c) => s + c.totalAmount, 0))}
            icon={<Clock className="h-5 w-5" />}
            accent="violet"
          />
          <KpiCard
            title="Verified & Routed"
            value={verifiedCount}
            subtitle="Sent to Client Authoriser (L2)"
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="emerald"
          />
          <KpiCard
            title="Active Smart Flags"
            value={openFlags}
            subtitle="Fuel, odometer & bill checks"
            icon={<AlertTriangle className="h-5 w-5" />}
            accent="amber"
          />
          <KpiCard
            title="Assigned Employees"
            value={assignedEmployees}
            subtitle="Under your verification queue"
            icon={<Users className="h-5 w-5" />}
            accent="cyan"
          />
        </div>

        <Card className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setFilterMode("PENDING")}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  filterMode === "PENDING"
                    ? "cosmic-btn text-white"
                    : "bg-white/5 text-slate-400 hover:text-white"
                }`}
              >
                Pending Review ({pendingQueue.length})
              </button>
              <button
                onClick={() => setFilterMode("ALL")}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  filterMode === "ALL"
                    ? "cosmic-btn text-white"
                    : "bg-white/5 text-slate-400 hover:text-white"
                }`}
              >
                All Assigned Claims ({claims.length})
              </button>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Search employee or claim ref..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-2.5 pr-4">Claim Ref</th>
                  <th className="py-2.5 pr-4">Employee</th>
                  <th className="py-2.5 pr-4">Travel Date</th>
                  <th className="py-2.5 pr-4">Route / Mode</th>
                  <th className="py-2.5 pr-4">Amount</th>
                  <th className="py-2.5 pr-4">Flags</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {displayed.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-xs text-slate-400">
                      No claims match this filter.
                    </td>
                  </tr>
                ) : (
                  displayed.map((c) => (
                    <tr key={c.id} className="hover:bg-white/[0.03]">
                      <td className="py-3 pr-4 font-mono text-xs text-cyan-300 font-semibold">
                        {c.claimRef}
                      </td>
                      <td className="py-3 pr-4">
                        <p className="text-xs font-medium text-white">{c.employee.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {c.employee.employeeId} · {c.employee.clientDivision}
                        </p>
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-300 whitespace-nowrap">
                        {formatDate(c.travelDate)}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-300">
                        <p className="max-w-[200px] truncate">
                          {c.fromLocation} → {c.toLocation}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {c.travelMode} · {c.claimedDistance} km
                        </p>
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
                      <td className="py-3 text-right whitespace-nowrap space-x-1.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setModalTab("messages");
                            setSelected(c);
                          }}
                        >
                          <MessageSquare className="h-3.5 w-3.5" /> Chat
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => {
                            setModalTab("details");
                            setSelected(c);
                          }}
                        >
                          <Eye className="h-3.5 w-3.5" /> Review
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {selected && (
        <ClaimDetailModal
          claim={selected}
          initialTab={modalTab}
          onClose={() => setSelected(null)}
          onUpdated={load}
          canApproveRole="VERIFIER"
          canResolveFlags
          canEditOcr
          helperEnabled={helperEnabled}
        />
      )}
    </AppShell>
  );
}
