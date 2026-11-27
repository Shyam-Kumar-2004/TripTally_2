"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card } from "@/components/ui/primitives";
import { FlagBadge } from "@/components/claims/StatusBadge";
import { ClaimDetailModal } from "@/components/claims/ClaimDetailDrawer";
import { ClaimListItem } from "@/types";
import { Eye } from "lucide-react";

export default function HrDistanceVerificationPage() {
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
      title="Distance & Odometer Verification"
      subtitle="Compare claimed KM against opening/closing odometer readings and review Verifier & Client decisions."
    >
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-slate-400">
                <th className="py-2.5 pr-4">Claim Ref</th>
                <th className="py-2.5 pr-4">Employee</th>
                <th className="py-2.5 pr-4">Route</th>
                <th className="py-2.5 pr-4">Opening KM</th>
                <th className="py-2.5 pr-4">Closing KM</th>
                <th className="py-2.5 pr-4">Odometer Delta</th>
                <th className="py-2.5 pr-4">Claimed KM</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {claims.map((c) => {
                const delta =
                  c.openingKm !== null && c.closingKm !== null
                    ? Number((c.closingKm - c.openingKm).toFixed(1))
                    : null;
                const distFlag = c.flags.find(
                  (f) => f.flagType === "ODOMETER_INVALID" || f.flagType === "DISTANCE_MISMATCH"
                );
                return (
                  <tr key={c.id} className="hover:bg-white/[0.03]">
                    <td className="py-3 pr-4 font-mono text-xs text-cyan-300 font-semibold">
                      {c.claimRef}
                    </td>
                    <td className="py-3 pr-4 text-xs text-white">{c.employee.name}</td>
                    <td className="py-3 pr-4 text-xs text-slate-300 max-w-[180px] truncate">
                      {c.fromLocation} → {c.toLocation}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-300">
                      {c.openingKm ?? "—"}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-300">
                      {c.closingKm ?? "—"}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-cyan-300">
                      {delta !== null ? `${delta} km` : "—"}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-white">
                      {c.claimedDistance} km
                    </td>
                    <td className="py-3 pr-4">
                      {distFlag ? (
                        <FlagBadge
                          flagType={distFlag.flagType}
                          severity={distFlag.severity}
                          resolved={Boolean(distFlag.resolvedAt)}
                        />
                      ) : (
                        <span className="text-xs text-emerald-400">✓ Verified</span>
                      )}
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
