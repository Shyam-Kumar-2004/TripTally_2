"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, EmptyState } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/claims/StatusBadge";
import { ClaimDetailModal } from "@/components/claims/ClaimDetailDrawer";
import { ClaimListItem } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { FileCheck2, Eye } from "lucide-react";

export default function HrMissingDocsPage() {
  const [claims, setClaims] = useState<ClaimListItem[]>([]);
  const [selected, setSelected] = useState<ClaimListItem | null>(null);

  async function load() {
    const res = await fetch("/api/claims");
    if (res.ok) {
      const all: ClaimListItem[] = (await res.json()).claims || [];
      setClaims(
        all.filter(
          (c) =>
            c.attachments.length === 0 ||
            c.flags.some((f) => f.flagType === "MISSING_DOCUMENT" || f.flagType === "LOW_OCR_CONFIDENCE")
        )
      );
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <AppShell
      role="HR_TADA_COORDINATOR"
      title="Missing & Unclear Documents"
      subtitle="Claims lacking supporting bills, travel sheets, or flagged with low OCR legibility."
    >
      {claims.length === 0 ? (
        <EmptyState
          icon={<FileCheck2 className="h-7 w-7 text-emerald-400" />}
          title="100% Supporting Document Coverage"
          description="Every submitted claim currently has valid supporting bills attached with legible OCR proof."
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-2.5 pr-4">Claim Ref</th>
                  <th className="py-2.5 pr-4">Employee</th>
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Attachments</th>
                  <th className="py-2.5 pr-4">Amount</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {claims.map((c) => (
                  <tr key={c.id} className="hover:bg-white/[0.03]">
                    <td className="py-3 pr-4 font-mono text-xs text-cyan-300 font-semibold">
                      {c.claimRef}
                    </td>
                    <td className="py-3 pr-4 text-xs text-white">{c.employee.name}</td>
                    <td className="py-3 pr-4 text-xs text-slate-300">{formatDate(c.travelDate)}</td>
                    <td className="py-3 pr-4 text-xs text-amber-300">
                      {c.attachments.length} file(s)
                    </td>
                    <td className="py-3 pr-4 font-semibold text-white">
                      {formatCurrency(c.totalAmount)}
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
      )}

      {selected && (
        <ClaimDetailModal
          claim={selected}
          onClose={() => setSelected(null)}
          onUpdated={load}
          canResolveFlags
        />
      )}
    </AppShell>
  );
}
