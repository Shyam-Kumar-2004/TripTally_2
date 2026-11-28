"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, KpiCard } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/claims/StatusBadge";
import { ClaimDetailModal } from "@/components/claims/ClaimDetailDrawer";
import { ClaimStatusModal } from "@/components/claims/ClaimStatusModal";
import { TrendChart } from "@/components/shared/TrendChart";
import { AuthUserDTO, ClaimListItem } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  FilePlus2,
  Wallet,
  CheckCircle2,
  Clock,
  RotateCcw,
  Sparkles,
  UserCheck,
  Car,
  ArrowRight,
  Activity,
  MessageSquare,
} from "lucide-react";

export default function EmployeeDashboardPage() {
  const [user, setUser] = useState<AuthUserDTO | null>(null);
  const [claims, setClaims] = useState<ClaimListItem[]>([]);
  const [stats, setStats] = useState<{
    totalAmount: number;
    approvedAmount: number;
    pendingAmount: number;
    returnedCount: number;
    totalClaims: number;
  }>({ totalAmount: 0, approvedAmount: 0, pendingAmount: 0, returnedCount: 0, totalClaims: 0 });
  const [trend, setTrend] = useState<{ date: string; amount: number; count: number }[]>([]);
  const [openCycleName, setOpenCycleName] = useState("—");
  const [selectedClaim, setSelectedClaim] = useState<ClaimListItem | null>(null);
  const [modalTab, setModalTab] = useState<"details" | "messages">("details");
  const [statusClaim, setStatusClaim] = useState<ClaimListItem | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const [meRes, claimsRes, statsRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch("/api/claims"),
        fetch("/api/dashboard/stats"),
      ]);
      if (meRes.ok) setUser((await meRes.json()).user);
      if (claimsRes.ok) setClaims((await claimsRes.json()).claims || []);
      if (statsRes.ok) {
        const d = await statsRes.json();
        setStats(d.stats);
        setTrend(d.trend || []);
        setOpenCycleName(d.openCycle?.name || "No Open Cycle");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const emp = user?.employeeProfile;
  const returnedClaims = claims.filter((c) => c.status.endsWith("_RETURNED"));

  return (
    <AppShell
      role="EMPLOYEE"
      title={`Welcome${user?.name ? `, ${user.name}` : ""}`}
      subtitle="Submit TADA claims, capture bills via camera, confirm local OCR, and track approvals."
    >
      <div className="space-y-6">
        {/* Employee Master Identity Strip */}
        <Card className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-violet-400/25">
          <div className="flex flex-wrap items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-violet-600 to-cyan-500 flex items-center justify-center text-white font-bold text-lg shadow-glow-sm">
              {emp?.employeeId?.slice(-3) || "EMP"}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-400/30 px-2 py-0.5 rounded-md">
                  {emp?.employeeId || "—"}
                </span>
                <h2 className="text-base font-semibold text-white">{emp?.name || user?.name}</h2>
                <span className="text-xs text-slate-400">· {emp?.clientDivision || "—"}</span>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 mt-1">
                <span className="inline-flex items-center gap-1">
                  <UserCheck className="h-3.5 w-3.5 text-violet-400" />
                  Verifier: <strong className="text-slate-200">{emp?.verifier?.name || "Unassigned"}</strong>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Car className="h-3.5 w-3.5 text-cyan-400" />
                  Vehicles:{" "}
                  <strong className="text-slate-200">
                    {emp?.vehicles?.length
                      ? emp.vehicles.map((v) => `${v.vehicleNumber} (${v.type})`).join(", ")
                      : "Public Transport / None"}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  Current Cycle: <strong>{openCycleName}</strong>
                </span>
              </div>
            </div>
          </div>

          <Link href="/employee/new-claim">
            <Button size="lg" className="w-full md:w-auto">
              <FilePlus2 className="h-4 w-4" /> Submit New Claim
            </Button>
          </Link>
        </Card>

        {/* KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            title="Submitted Total"
            value={formatCurrency(stats.totalAmount)}
            subtitle={`${stats.totalClaims} total claim(s)`}
            icon={<Wallet className="h-5 w-5" />}
            accent="violet"
          />
          <KpiCard
            title="Approved Amount"
            value={formatCurrency(stats.approvedAmount)}
            subtitle="Verified / Client Approved"
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="emerald"
          />
          <KpiCard
            title="Pending Approval"
            value={formatCurrency(stats.pendingAmount)}
            subtitle="In L1 / L2 / HR pipeline"
            icon={<Clock className="h-5 w-5" />}
            accent="cyan"
          />
          <KpiCard
            title="Returned / Rejected"
            value={stats.returnedCount}
            subtitle={
              returnedClaims.length > 0
                ? `${returnedClaims.length} need resubmission`
                : "No action required"
            }
            icon={<RotateCcw className="h-5 w-5" />}
            accent="amber"
          />
        </div>

        {/* Returned Claims Alert Banner */}
        {returnedClaims.length > 0 && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-amber-200">
                Action Required: {returnedClaims.length} Returned Claim(s)
              </h3>
              <p className="text-xs text-amber-100/80 mt-0.5">
                Review approver remarks, correct the claim or upload updated bills, and resubmit.
              </p>
            </div>
            <Link href="/employee/history">
              <Button variant="warning" size="sm">
                Correct &amp; Resubmit <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        )}

        {/* Chart + OCR Smart Insight Card (Resq.io layout) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-8">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-semibold text-white">Your Claim Trend</h3>
                <p className="text-xs text-slate-400">Submitted TADA value by travel date</p>
              </div>
              <span className="text-xs text-violet-300 bg-violet-500/15 border border-violet-400/30 rounded-full px-3 py-1">
                {openCycleName}
              </span>
            </div>
            <TrendChart data={trend} />
          </Card>

          <Card className="lg:col-span-4 bg-gradient-to-br from-violet-600/20 via-[#0e1129] to-cyan-500/10 border-violet-400/30 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-violet-200">
                <Sparkles className="h-4 w-4 text-cyan-300" />
                Local OCR Bill Assistant
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">
                Snap a photo of your fuel receipt or upload a PDF invoice. TripTally extracts the
                bill date, vendor, fuel litres, rate, total &amp; vehicle number right on the server
                for you to confirm.
              </p>
            </div>
            <div className="pt-4">
              <Link href="/employee/new-claim" className="block">
                <Button className="w-full">
                  Upload Bill &amp; Auto-Fill <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </Card>
        </div>

        {/* Recent Claims Table */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-white">Recent TADA Claims</h3>
            <Link
              href="/employee/history"
              className="text-xs text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="py-10 text-center text-sm text-slate-400">Loading your claims...</div>
          ) : claims.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              No claims submitted yet. Click &ldquo;Submit New Claim&rdquo; to begin.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-slate-400">
                    <th className="py-2.5 pr-4">Claim Ref</th>
                    <th className="py-2.5 pr-4">Travel Date</th>
                    <th className="py-2.5 pr-4">Route</th>
                    <th className="py-2.5 pr-4">Mode / KM</th>
                    <th className="py-2.5 pr-4">Amount</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {claims.slice(0, 8).map((c) => (
                    <tr key={c.id} className="hover:bg-white/[0.03] transition">
                      <td className="py-3 pr-4 font-mono text-xs text-cyan-300 font-semibold">
                        {c.claimRef}
                      </td>
                      <td className="py-3 pr-4 text-slate-300 whitespace-nowrap">
                        {formatDate(c.travelDate)}
                      </td>
                      <td className="py-3 pr-4 text-slate-200 max-w-[220px] truncate">
                        {c.fromLocation} → {c.toLocation}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-400 whitespace-nowrap">
                        {c.travelMode} · {c.claimedDistance} km
                      </td>
                      <td className="py-3 pr-4 font-semibold text-white whitespace-nowrap">
                        {formatCurrency(c.totalAmount)}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="py-3 text-right whitespace-nowrap space-x-1.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setStatusClaim(c)}
                        >
                          <Activity className="h-3.5 w-3.5 text-cyan-400" /> Status
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setModalTab("messages");
                            setSelectedClaim(c);
                          }}
                        >
                          <MessageSquare className="h-3.5 w-3.5" /> Chat
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setModalTab("details");
                            setSelectedClaim(c);
                          }}
                        >
                          Inspect
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      {statusClaim && (
        <ClaimStatusModal
          claim={statusClaim}
          onClose={() => setStatusClaim(null)}
          onOpenChat={() => {
            const t = statusClaim;
            setStatusClaim(null);
            setModalTab("messages");
            setSelectedClaim(t);
          }}
        />
      )}

      {selectedClaim && (
        <ClaimDetailModal
          claim={selectedClaim}
          initialTab={modalTab}
          onClose={() => setSelectedClaim(null)}
          onUpdated={load}
          canEditOcr
        />
      )}
    </AppShell>
  );
}
