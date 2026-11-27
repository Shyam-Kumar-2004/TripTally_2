"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card } from "@/components/ui/primitives";
import { FlagBadge } from "@/components/claims/StatusBadge";
import { ClaimDetailModal } from "@/components/claims/ClaimDetailDrawer";
import { ClaimListItem } from "@/types";
import { formatCurrency } from "@/lib/utils";
import { Eye } from "lucide-react";

export default function HrFuelVerificationPage() {
  const [claims, setClaims] = useState<ClaimListItem[]>([]);
  const [selected, setSelected] = useState<ClaimListItem | null>(null);

  async function load() {
    const res = await fetch("/api/claims");
    if (res.ok) setClaims((await res.json()).claims || []);
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <AppShell
      role="HR_TADA_COORDINATOR"
      title="Fuel Bill Verification"
      subtitle="Verify OCR-extracted fuel quantity × unit rate against printed bill totals and claimed amounts."
    >
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-slate-400">
                <th className="py-2.5 pr-4">Claim Ref</th>
                <th className="py-2.5 pr-4">Employee</th>
                <th className="py-2.5 pr-4">OCR Qty (L)</th>
                <th className="py-2.5 pr-4">OCR Rate (₹/L)</th>
                <th className="py-2.5 pr-4">Expected (Qty×Rate)</th>
                <th className="py-2.5 pr-4">OCR Bill Total</th>
                <th className="py-2.5 pr-4">Claimed Travel</th>
                <th className="py-2.5 pr-4">Check Result</th>
                <th className="py-2.5 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {claims.map((c) => {
                const ocr = c.attachments.find((a) => a.ocrRecord)?.ocrRecord;
                const qty = ocr?.extractedQuantity ?? null;
                const rate = ocr?.extractedRate ?? null;
                const expected = qty && rate ? qty * rate : null;
                const mismatchFlag = c.flags.find((f) => f.flagType === "AMOUNT_MISMATCH");

                return (
                  <tr key={c.id} className="hover:bg-white/[0.03]">
                    <td className="py-3 pr-4 font-mono text-xs text-cyan-300 font-semibold">
                      {c.claimRef}
                    </td>
                    <td className="py-3 pr-4 text-xs text-white">{c.employee.name}</td>
                    <td className="py-3 pr-4 text-xs text-slate-300">{qty ?? "—"}</td>
                    <td className="py-3 pr-4 text-xs text-slate-300">
                      {rate ? `₹${rate}` : "—"}
                    </td>
                    <td className="py-3 pr-4 text-xs text-cyan-200 font-semibold">
                      {expected !== null ? formatCurrency(expected) : "—"}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-200">
                      {ocr?.extractedTotal !== null && ocr?.extractedTotal !== undefined
                        ? formatCurrency(ocr.extractedTotal)
                        : "—"}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-white">
                      {formatCurrency(c.travelAmount)}
                    </td>
                    <td className="py-3 pr-4">
                      {mismatchFlag ? (
                        <FlagBadge
                          flagType={mismatchFlag.flagType}
                          severity={mismatchFlag.severity}
                          resolved={Boolean(mismatchFlag.resolvedAt)}
                        />
                      ) : (
                        <span className="text-xs text-emerald-400">✓ Matched</span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <Button size="sm" variant="secondary" onClick={() => setSelected(c)}>
                        <Eye className="h-3.5 w-3.5" /> Inspect
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {selected && (
        <ClaimDetailModal
          claim={selected}
          onClose={() => setSelected(null)}
          onUpdated={load}
          canResolveFlags
          canEditOcr
        />
      )}
    </AppShell>
  );
}
