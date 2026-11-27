"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, KpiCard } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/claims/StatusBadge";
import { TrendChart } from "@/components/shared/TrendChart";
import { ClaimListItem } from "@/types";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import {
  Database,
  CheckCircle2,
  AlertTriangle,
  Layers,
  ArrowRight,
  Sparkles,
} from "lucide-react";

export default function HrDashboardPage() {
  const [claims, setClaims] = useState<ClaimListItem[]>([]);
  const [stats, setStats] = useState({
    totalClaims: 0,
    totalAmount: 0,
    clientApprovedCount: 0,
    returnedCount: 0,
    openFlagsCount: 0,
    batchCount: 0,
    invoicedTotal: 0,
  });
  const [trend, setTrend] = useState<{ date: string; amount: number; count: number }[]>([]);
  const [recentLogs, setRecentLogs] = useState<
    { id: string; action: string; entityType: string; createdAt: string; user?: { name: string } }[]
  >([]);
  const [cycleName, setCycleName] = useState("—");

  useEffect(() => {
    Promise.all([fetch("/api/claims"), fetch("/api/dashboard/stats")])
      .then(async ([cRes, sRes]) => {
        if (cRes.ok) setClaims((await cRes.json()).claims || []);
        if (sRes.ok) {
          const d = await sRes.json();
          setStats(d.stats);
          setTrend(d.trend || []);
          setRecentLogs(d.recentLogs || []);
          setCycleName(d.openCycle?.name || "No Open Cycle");
        }
      })
      .catch(() => {});
  }, []);

  const readyForBatch = claims.filter((c) => c.status === "CLIENT_APPROVED");

  return (
    <AppShell
      role="HR_TADA_COORDINATOR"
      title="HR TADA Coordinator Dashboard"
      subtitle="Post-authorisation checks, saved archive of every user's claims, batch consolidation, PDF/Excel packs & client invoice sharing."
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            title="All Saved Claims"
            value={stats.totalClaims}
            subtitle={formatCurrency(stats.totalAmount)}
            icon={<Database className="h-5 w-5" />}
            accent="violet"
          />
          <KpiCard
            title="Client-Authorised Ready"
            value={readyForBatch.length}
            subtitle={formatCurrency(readyForBatch.reduce((s, c) => s + c.totalAmount, 0))}
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="emerald"
          />
          <KpiCard
            title="Open Exceptions / Flags"
            value={stats.openFlagsCount}
            subtitle={`${stats.returnedCount} returned / rejected`}
            icon={<AlertTriangle className="h-5 w-5" />}
            accent="amber"
          />
          <KpiCard
            title="Claim Batches"
            value={stats.batchCount}
            subtitle={`Active Cycle: ${cycleName}`}
            icon={<Layers className="h-5 w-5" />}
            accent="cyan"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-8">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-semibold text-white">Organisation TADA Trend</h3>
                <p className="text-xs text-slate-400">Daily claim amount across all clients</p>
              </div>
              <Link href="/hr/batches">
                <Button size="sm">
                  Consolidate Batch <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
            <TrendChart data={trend} />
          </Card>

          <Card className="lg:col-span-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-cyan-300" />
                Recent Audit Activity
              </h3>
              <Link href="/hr/audit" className="text-xs text-cyan-300 hover:underline">
                Full log
              </Link>
            </div>
            <div className="space-y-3">
              {recentLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="flex items-start gap-2.5 text-xs">
                  <span className="mt-1.5 h-2 w-2 rounded-full bg-violet-400 shrink-0 shadow-glow-sm" />
                  <div className="min-w-0">
                    <p className="text-slate-200 font-medium truncate">
                      {log.action.replace(/_/g, " ")}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {log.user?.name || "System"} · {formatDateTime(log.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Ready for Post-Authorisation Consolidation */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-white">
                Client-Authorised Claims Pending HR Consolidation
              </h3>
              <p className="text-xs text-slate-400">
                Only claims with Level 1 Verifier and Level 2 Client Authoriser approvals appear here.
              </p>
            </div>
            <Link href="/hr/batches">
              <Button variant="secondary" size="sm">
                Manage Batches <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-2 pr-4">Claim Ref</th>
                  <th className="py-2 pr-4">Employee</th>
                  <th className="py-2 pr-4">Client</th>
                  <th className="py-2 pr-4">Cycle</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {readyForBatch.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                      No client-authorised claims waiting for consolidation right now.
                    </td>
                  </tr>
                ) : (
                  readyForBatch.map((c) => (
                    <tr key={c.id} className="hover:bg-white/[0.03]">
                      <td className="py-3 pr-4 font-mono text-xs text-cyan-300 font-semibold">
                        {c.claimRef}
                      </td>
                      <td className="py-3 pr-4 text-xs text-white">
                        {c.employee.name} ({c.employee.employeeId})
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-300">
                        {c.employee.clientDivision}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-300">{c.cycle.name}</td>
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
      </div>
    </AppShell>
  );
}
