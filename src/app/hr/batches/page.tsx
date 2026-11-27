"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, Input, Select } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/claims/StatusBadge";
import { ClaimListItem } from "@/types";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Layers, Lock, FileSpreadsheet, FileText, CheckSquare } from "lucide-react";
import { toast } from "sonner";

interface BatchItem {
  id: string;
  batchRef: string;
  clientDivision: string;
  totalAmount: number;
  manualVerifiedTotal: number | null;
  employeeCount: number;
  claimCount: number;
  status: string;
  frozenAt: string | null;
  cycle: { id: string; name: string };
  invoice?: { id: string; invoiceNumber: string; status: string } | null;
}

export default function HrBatchesPage() {
  const [eligibleClaims, setEligibleClaims] = useState<ClaimListItem[]>([]);
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [cycles, setCycles] = useState<{ id: string; name: string }[]>([]);
  const [selectedCycleId, setSelectedCycleId] = useState("");
  const [selectedClient, setSelectedClient] = useState("ALL");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [manualTotalMap, setManualTotalMap] = useState<Record<string, string>>({});
  const [creating, setCreating] = useState(false);
  const [freezingId, setFreezingId] = useState<string | null>(null);

  async function load() {
    const [cRes, bRes, cyRes] = await Promise.all([
      fetch("/api/claims?queue=post-auth"),
      fetch("/api/batches"),
      fetch("/api/cycles"),
    ]);
    if (cRes.ok) {
      const list: ClaimListItem[] = (await cRes.json()).claims || [];
      setEligibleClaims(list.filter((c) => !c.batch));
    }
    if (bRes.ok) setBatches((await bRes.json()).batches || []);
    if (cyRes.ok) {
      const cy = (await cyRes.json()).cycles || [];
      setCycles(cy);
      if (cy[0] && !selectedCycleId) setSelectedCycleId(cy[0].id);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const clients = Array.from(new Set(eligibleClaims.map((c) => c.employee.clientDivision)));
  const filteredEligible = eligibleClaims.filter((c) => {
    if (selectedCycleId && c.cycle.id !== selectedCycleId) return false;
    if (selectedClient !== "ALL" && c.employee.clientDivision !== selectedClient) return false;
    return true;
  });

  function toggleId(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleCreateBatch() {
    if (selectedIds.length === 0) {
      toast.error("Select at least one Client-Authorised claim to consolidate.");
      return;
    }
    const chosen = eligibleClaims.filter((c) => selectedIds.includes(c.id));
    const clientDivision =
      selectedClient !== "ALL" ? selectedClient : chosen[0].employee.clientDivision;
    const cycleId = chosen[0].cycle.id;

    setCreating(true);
    try {
      const res = await fetch("/api/batches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cycleId, clientDivision, claimIds: selectedIds }),
      });
      const d = await res.json();
      if (!res.ok) toast.error(d.error || "Batch consolidation failed");
      else {
        toast.success(`Batch ${d.batch.batchRef} created! Verify totals before freezing.`);
        setSelectedIds([]);
        load();
      }
    } finally {
      setCreating(false);
    }
  }

  async function handleFreeze(b: BatchItem) {
    const manualVal = manualTotalMap[b.id];
    if (!manualVal) {
      toast.warning(
        `Enter your independently checked manual total (${b.totalAmount.toFixed(2)}) before freezing.`
      );
      return;
    }
    setFreezingId(b.id);
    try {
      const res = await fetch(`/api/batches/${b.id}/freeze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ manualVerifiedTotal: Number(manualVal) }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast.error(d.error || "Cannot freeze batch");
      } else {
        toast.success(`Batch ${b.batchRef} FROZEN and routed to Finance for invoicing!`);
        load();
      }
    } finally {
      setFreezingId(null);
    }
  }

  return (
    <AppShell
      role="HR_TADA_COORDINATOR"
      title="Claim Batch Consolidation & Freeze"
      subtitle="Consolidate Client-Authorised claims by client & cycle, reconcile totals against Excel, and freeze for Finance handover."
    >
      <div className="space-y-6">
        {/* Step 1: Consolidate Eligible Client-Authorised Claims */}
        <Card className="space-y-4 border-violet-400/25">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                <Layers className="h-4 w-4 text-cyan-300" />
                Eligible Client-Authorised Claims ({filteredEligible.length})
              </h2>
              <p className="text-xs text-slate-400">
                Strict Control: Only claims approved by Verifier (L1) &amp; Client Authoriser (L2)
                can be consolidated.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-48">
                <Select value={selectedCycleId} onChange={(e) => setSelectedCycleId(e.target.value)}>
                  {cycles.map((cy) => (
                    <option key={cy.id} value={cy.id}>
                      {cy.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="w-40">
                <Select value={selectedClient} onChange={(e) => setSelectedClient(e.target.value)}>
                  <option value="ALL">All Clients</option>
                  {clients.map((cl) => (
                    <option key={cl} value={cl}>
                      {cl}
                    </option>
                  ))}
                </Select>
              </div>
              <Button loading={creating} onClick={handleCreateBatch}>
                <CheckSquare className="h-4 w-4" /> Create Batch ({selectedIds.length})
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-2 pr-3 w-8">Pick</th>
                  <th className="py-2 pr-4">Claim Ref</th>
                  <th className="py-2 pr-4">Employee</th>
                  <th className="py-2 pr-4">Client</th>
                  <th className="py-2 pr-4">Total Amount</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredEligible.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                      No unbatched Client-Authorised claims for this selection.
                    </td>
                  </tr>
                ) : (
                  filteredEligible.map((c) => (
                    <tr key={c.id} className="hover:bg-white/[0.03]">
                      <td className="py-3 pr-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(c.id)}
                          onChange={() => toggleId(c.id)}
                          className="h-4 w-4 accent-violet-500 rounded"
                        />
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-cyan-300 font-semibold">
                        {c.claimRef}
                      </td>
                      <td className="py-3 pr-4 text-xs text-white">
                        {c.employee.name} ({c.employee.employeeId})
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-300">
                        {c.employee.clientDivision}
                      </td>
                      <td className="py-3 pr-4 font-bold text-white">
                        {formatCurrency(c.totalAmount)}
                      </td>
                      <td className="py-3">
                        <StatusBadge status={c.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Step 2: Existing Batches with Reconciliation & Freeze Control */}
        <Card className="space-y-4">
          <h2 className="text-base font-semibold text-white">Consolidated Claim Batches</h2>
          <div className="space-y-3">
            {batches.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No batches created yet.</p>
            ) : (
              batches.map((b) => (
                <div
                  key={b.id}
                  className="rounded-2xl border border-violet-500/20 bg-white/[0.02] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-bold text-cyan-300">
                        {b.batchRef}
                      </span>
                      <StatusBadge status={b.status} />
                      <span className="text-xs text-slate-300">
                        {b.clientDivision} · {b.cycle.name}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      {b.claimCount} claim(s) · {b.employeeCount} employee(s) · System Total:{" "}
                      <strong className="text-white">{formatCurrency(b.totalAmount)}</strong>
                      {b.frozenAt ? ` · Frozen ${formatDateTime(b.frozenAt)}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`/api/reports/excel?batchId=${b.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 hover:bg-emerald-500/20"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
                    </a>
                    <a
                      href={`/api/reports/pdf?batchId=${b.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/30 bg-violet-500/10 px-3 py-2 text-xs text-violet-200 hover:bg-violet-500/20"
                    >
                      <FileText className="h-3.5 w-3.5" /> PDF Pack
                    </a>

                    {b.status === "DRAFT" && (
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          step="0.01"
                          placeholder={`Verify ₹${b.totalAmount.toFixed(2)}`}
                          value={manualTotalMap[b.id] ?? ""}
                          onChange={(e) =>
                            setManualTotalMap((prev) => ({ ...prev, [b.id]: e.target.value }))
                          }
                          className="w-40 py-1.5 text-xs"
                        />
                        <Button
                          size="sm"
                          loading={freezingId === b.id}
                          onClick={() => handleFreeze(b)}
                        >
                          <Lock className="h-3.5 w-3.5" /> Freeze Batch
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
