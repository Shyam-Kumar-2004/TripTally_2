"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, EmptyState } from "@/components/ui/primitives";
import { FlagBadge, StatusBadge } from "@/components/claims/StatusBadge";
import { ClaimDetailModal } from "@/components/claims/ClaimDetailDrawer";
import { ClaimListItem } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ShieldCheck, Eye } from "lucide-react";

export default function HrDuplicatesPage() {
  const [claims, setClaims] = useState<ClaimListItem[]>([]);
  const [selected, setSelected] = useState<ClaimListItem | null>(null);

  async function load() {
    const res = await fetch("/api/claims?flagType=DUPLICATE_FILE");
    if (res.ok) setClaims((await res.json()).claims || []);
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <AppShell
      role="HR_TADA_COORDINATOR"
      title="Duplicate Bill & Claim Detection"
      subtitle="Automatic SHA-256 file hash matches and repeat employee/date/amount warnings."
    >
      {claims.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="h-7 w-7 text-emerald-400" />}
          title="No Duplicate Bills Detected"
          description="SHA-256 cryptographic hashing and business-rule checks found zero duplicate uploads across all claims."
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
                  <th className="py-2.5 pr-4">Amount</th>
                  <th className="py-2.5 pr-4">Duplicate Details</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {claims.map((c) => {
                  const dupFlag = c.flags.find((f) => f.flagType === "DUPLICATE_FILE");
                  return (
                    <tr key={c.id} className="hover:bg-white/[0.03]">
                      <td className="py-3 pr-4 font-mono text-xs text-cyan-300 font-semibold">
                        {c.claimRef}
                      </td>
                      <td className="py-3 pr-4 text-xs text-white">{c.employee.name}</td>
                      <td className="py-3 pr-4 text-xs text-slate-300">
                        {formatDate(c.travelDate)}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-white">
                        {formatCurrency(c.totalAmount)}
                      </td>
                      <td className="py-3 pr-4 text-xs text-rose-200 max-w-xs">
                        {dupFlag && (
                          <div className="space-y-1">
                            <FlagBadge
                              flagType={dupFlag.flagType}
                              severity={dupFlag.severity}
                              resolved={Boolean(dupFlag.resolvedAt)}
                            />
                            <p className="text-[11px] text-slate-300">{dupFlag.details}</p>
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="py-3 text-right">
                        <Button size="sm" variant="secondary" onClick={() => setSelected(c)}>
                          <Eye className="h-3.5 w-3.5" /> Review
                        </Button>
                      </td>
                    </tr>
                  );
                })}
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
