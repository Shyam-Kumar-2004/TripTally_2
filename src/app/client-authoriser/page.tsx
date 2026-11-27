"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, KpiCard } from "@/components/ui/primitives";
import { StatusBadge, FlagBadge } from "@/components/claims/StatusBadge";
import { ClaimDetailModal } from "@/components/claims/ClaimDetailDrawer";
import { ClaimListItem } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ShieldCheck, Database, CheckCircle2, Clock, Eye, ArrowRight } from "lucide-react";

export default function ClientAuthoriserDashboardPage() {
  const [allClaims, setAllClaims] = useState<ClaimListItem[]>([]);
  const [selected, setSelected] = useState<ClaimListItem | null>(null);
  const [helperEnabled, setHelperEnabled] = useState(false);

  async function load() {
    const [cRes, sRes] = await Promise.all([
      fetch("/api/claims"),
      fetch("/api/admin/settings"),
    ]);
    if (cRes.ok) setAllClaims((await cRes.json()).claims || []);
    if (sRes.ok) setHelperEnabled((await sRes.json()).settings?.rejection_helper_enabled === "true");
  }

  useEffect(() => {
    load();
  }, []);

  const queue = allClaims.filter((c) => c.status === "VERIFIER_APPROVED");
  const clientApproved = allClaims.filter((c) =>
    ["CLIENT_APPROVED", "HR_APPROVED", "BATCH_INCLUDED", "INVOICED", "PAID"].includes(c.status)
  );
  const queueTotal = queue.reduce((s, c) => s + c.totalAmount, 0);
  const uniqueEmployeesInQueue = new Set(queue.map((c) => c.employee.employeeId)).size;

  return (
    <AppShell
      role="CLIENT_AUTHORISER"
      title="Client Authoriser Portal (Level 2)"
      subtitle="Review verifier-approved claims with supporting bills & evidence. Every user's claims are persistently saved for your archive."
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            title="Pending L2 Authorisation"
            value={queue.length}
            subtitle={`${uniqueEmployeesInQueue} employee(s) · ${formatCurrency(queueTotal)}`}
            icon={<Clock className="h-5 w-5" />}
            accent="violet"
          />
          <KpiCard
            title="Client Authorised"
            value={clientApproved.length}
            subtitle={formatCurrency(clientApproved.reduce((s, c) => s + c.totalAmount, 0))}
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="emerald"
          />
          <KpiCard
            title="Saved All-User Archive"
            value={allClaims.length}
            subtitle="100% of submitted claims retained"
            icon={<Database className="h-5 w-5" />}
            accent="cyan"
          />
          <KpiCard
            title="Approval Control"
            value="Strict L1→L2"
            subtitle="HR blocked until L2 sign-off"
            icon={<ShieldCheck className="h-5 w-5" />}
            accent="amber"
          />
        </div>

        {/* Pending Verifier-Approved Queue */}
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white">
                Verifier-Approved Queue (Ready for Level 2 Authorisation)
              </h2>
              <p className="text-xs text-slate-400">
                Inspect bills, fuel/distance exceptions, and record Client Authoriser decision + evidence.
              </p>
            </div>
            <Link href="/client-authoriser/all-claims">
              <Button variant="secondary" size="sm">
                Open All Saved Claims ({allClaims.length}) <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-2.5 pr-4">Claim Ref</th>
                  <th className="py-2.5 pr-4">Employee / Client</th>
                  <th className="py-2.5 pr-4">Travel Date</th>
                  <th className="py-2.5 pr-4">Route &amp; Distance</th>
                  <th className="py-2.5 pr-4">Total Amount</th>
                  <th className="py-2.5 pr-4">Exceptions</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {queue.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-xs text-slate-400">
                      No claims currently awaiting Client Authorisation.
                    </td>
                  </tr>
                ) : (
                  queue.map((c) => (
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
                      <td className="py-3 pr-4 font-bold text-white whitespace-nowrap">
                        {formatCurrency(c.totalAmount)}
                      </td>
                      <td className="py-3 pr-4">
                        {c.flags.length === 0 ? (
                          <span className="text-xs text-emerald-400">Verified Clean</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {c.flags.map((f) => (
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
                      <td className="py-3 text-right">
                        <Button size="sm" onClick={() => setSelected(c)}>
                          <Eye className="h-3.5 w-3.5" /> Authorise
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
          onClose={() => setSelected(null)}
          onUpdated={load}
          canApproveRole="CLIENT_AUTHORISER"
          canResolveFlags
          helperEnabled={helperEnabled}
        />
      )}
    </AppShell>
  );
}
