"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Card, EmptyState } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/claims/StatusBadge";
import { formatCurrency } from "@/lib/utils";
import { FileSpreadsheet, FileText, Download, ExternalLink, Layers } from "lucide-react";

interface BatchExportRow {
  id: string;
  batchRef: string;
  clientDivision: string;
  totalAmount: number;
  claimCount: number;
  employeeCount: number;
  status: string;
  cycle: { name: string };
}

export default function HrExportsPage() {
  const [batches, setBatches] = useState<BatchExportRow[]>([]);

  useEffect(() => {
    fetch("/api/batches")
      .then((r) => (r.ok ? r.json() : { batches: [] }))
      .then((d) => setBatches(d.batches || []));
  }, []);

  return (
    <AppShell
      role="HR_TADA_COORDINATOR"
      title="Consolidated PDF Packs & Formula Excel Exports"
      subtitle="Generate employee-wise Excel workbooks with SUM formulas and merged Consolidated PDF packs with supporting bills."
    >
      {batches.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-7 w-7 text-violet-300" />}
          title="No Claim Batches Available Yet"
          description="Consolidate Client-Authorised claims under Claim Batches first to generate PDF packs and Finance Excel exports."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {batches.map((b) => (
            <Card key={b.id} hover className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-mono text-sm font-bold text-cyan-300">{b.batchRef}</span>
                  <h3 className="text-base font-semibold text-white mt-0.5">
                    {b.clientDivision} — {b.cycle.name}
                  </h3>
                </div>
                <StatusBadge status={b.status} />
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-xl bg-white/[0.03] p-2.5 border border-white/10">
                  <span className="text-slate-400 block">Claims</span>
                  <span className="text-white font-semibold">{b.claimCount}</span>
                </div>
                <div className="rounded-xl bg-white/[0.03] p-2.5 border border-white/10">
                  <span className="text-slate-400 block">Employees</span>
                  <span className="text-white font-semibold">{b.employeeCount}</span>
                </div>
                <div className="rounded-xl bg-violet-500/15 p-2.5 border border-violet-400/30">
                  <span className="text-violet-200 block">Batch Total</span>
                  <span className="text-white font-bold">{formatCurrency(b.totalAmount)}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/10">
                <a
                  href={`/api/reports/pdf?batchId=${b.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="cosmic-btn rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5"
                >
                  <FileText className="h-4 w-4" /> Preview PDF Pack
                  <ExternalLink className="h-3 w-3" />
                </a>
                <a
                  href={`/api/reports/excel?batchId=${b.id}`}
                  className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 hover:bg-emerald-500/25 px-3.5 py-2.5 text-xs font-semibold text-emerald-200 inline-flex items-center justify-center gap-1.5 transition"
                >
                  <FileSpreadsheet className="h-4 w-4" /> Download Excel
                  <Download className="h-3 w-3" />
                </a>
              </div>
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}
