"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Card, KpiCard } from "@/components/ui/primitives";
import { TrendChart } from "@/components/shared/TrendChart";
import { UserRole } from "@/lib/constants";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  BarChart3,
  CheckCircle2,
  Clock,
  MessageSquare,
  Wallet,
  Activity,
} from "lucide-react";

const PIE_COLORS = ["#8b5cf6", "#22d3ee", "#10b981", "#f59e0b", "#f43f5e", "#6366f1"];

interface StatsPayload {
  userSummary: { name: string; role: string; mobile: string };
  stats: {
    totalClaims: number;
    totalAmount: number;
    approvedAmount: number;
    pendingAmount: number;
    returnedCount: number;
    myApprovalsTotal: number;
    myApprovedCount: number;
    myReturnedCount: number;
    myRejectedCount: number;
    myHandledAmount: number;
    myMessagesCount: number;
    myActivityCount: number;
    myPaymentsRecordedCount: number;
    myPaymentsRecordedAmount: number;
    invoicedTotal: number;
    paidTotal: number;
    batchCount: number;
  };
  trend: { date: string; amount: number; count: number }[];
  statusBreakdown: { name: string; value: number }[];
  categoryBreakdown: { name: string; count: number; amount: number }[];
  recentLogs: { id: string; action: string; entityType: string; createdAt: string }[];
}

/**
 * Dedicated Personal Analytics page available to EVERY user EXCEPT ADMIN.
 * Strictly displays ONLY that particular user's own claim stats and activity visualizations.
 */
export function UserAnalyticsView({
  role,
}: {
  role: Exclude<UserRole, "ADMIN">;
}) {
  const [data, setData] = useState<StatsPayload | null>(null);

  useEffect(() => {
    fetch("/api/dashboard/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setData(d);
      })
      .catch(() => {});
  }, []);

  const st = data?.stats;
  const isEmployee = role === "EMPLOYEE";
  const isFinance = role === "FINANCE";
  const isReviewer =
    role === "VERIFIER" || role === "HR_TADA_COORDINATOR" || role === "CLIENT_AUTHORISER";

  return (
    <AppShell
      role={role}
      title="My Personal Analytics"
      subtitle={`Personal claim stats and activity visualizations exclusively for ${
        data?.userSummary?.name || "your account"
      }.`}
    >
      <div className="space-y-6">
        {/* Strictly Personal KPIs */}
        {isEmployee && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              title="My Total Claims"
              value={st?.totalClaims ?? 0}
              subtitle={formatCurrency(st?.totalAmount ?? 0)}
              icon={<Wallet className="h-5 w-5" />}
              accent="violet"
            />
            <KpiCard
              title="My Approved Value"
              value={formatCurrency(st?.approvedAmount ?? 0)}
              subtitle="Verified / Approved claims"
              icon={<CheckCircle2 className="h-5 w-5" />}
              accent="emerald"
            />
            <KpiCard
              title="My Pending Value"
              value={formatCurrency(st?.pendingAmount ?? 0)}
              subtitle={`${st?.returnedCount ?? 0} returned / rejected`}
              icon={<Clock className="h-5 w-5" />}
              accent="cyan"
            />
            <KpiCard
              title="My App Activity"
              value={st?.myActivityCount ?? 0}
              subtitle={`${st?.myMessagesCount ?? 0} messages sent`}
              icon={<Activity className="h-5 w-5" />}
              accent="amber"
            />
          </div>
        )}

        {isReviewer && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              title="My Total Decisions"
              value={st?.myApprovalsTotal ?? 0}
              subtitle={formatCurrency(st?.myHandledAmount ?? 0)}
              icon={<BarChart3 className="h-5 w-5" />}
              accent="violet"
            />
            <KpiCard
              title="Approved by Me"
              value={st?.myApprovedCount ?? 0}
              subtitle={`${st?.batchCount ?? 0} batch(es) frozen by me`}
              icon={<CheckCircle2 className="h-5 w-5" />}
              accent="emerald"
            />
            <KpiCard
              title="Returned / Rejected by Me"
              value={(st?.myReturnedCount ?? 0) + (st?.myRejectedCount ?? 0)}
              subtitle={`${st?.myReturnedCount ?? 0} returned · ${st?.myRejectedCount ?? 0} rejected`}
              icon={<Clock className="h-5 w-5" />}
              accent="amber"
            />
            <KpiCard
              title="My Messages & Actions"
              value={st?.myActivityCount ?? 0}
              subtitle={`${st?.myMessagesCount ?? 0} claim messages sent`}
              icon={<MessageSquare className="h-5 w-5" />}
              accent="cyan"
            />
          </div>
        )}

        {isFinance && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              title="Payments Recorded by Me"
              value={st?.myPaymentsRecordedCount ?? 0}
              subtitle={formatCurrency(st?.myPaymentsRecordedAmount ?? 0)}
              icon={<CheckCircle2 className="h-5 w-5" />}
              accent="emerald"
            />
            <KpiCard
              title="Invoiced Total"
              value={formatCurrency(st?.invoicedTotal ?? 0)}
              subtitle="Finance pipeline"
              icon={<Wallet className="h-5 w-5" />}
              accent="violet"
            />
            <KpiCard
              title="Settled Total"
              value={formatCurrency(st?.paidTotal ?? 0)}
              subtitle="Collected payments"
              icon={<BarChart3 className="h-5 w-5" />}
              accent="cyan"
            />
            <KpiCard
              title="My Recorded Actions"
              value={st?.myActivityCount ?? 0}
              subtitle="Personal audit trail"
              icon={<Activity className="h-5 w-5" />}
              accent="amber"
            />
          </div>
        )}

        {/* Visualizations Row 1: Activity Trend + Bar Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7">
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-white">My Activity &amp; Claim Value Trend</h3>
              <p className="text-xs text-slate-400">
                Chronological overview of your personal claim/review volume
              </p>
            </div>
            <TrendChart data={data?.trend || []} />
          </Card>

          <Card className="lg:col-span-5">
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-white">
                {isEmployee
                  ? "My Claims by Travel Mode"
                  : isFinance
                  ? "Invoices by Status"
                  : "My Personal Action Breakdown"}
              </h3>
              <p className="text-xs text-slate-400">Count breakdown across your activity</p>
            </div>
            <div className="w-full h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={
                    data?.categoryBreakdown?.length
                      ? data.categoryBreakdown
                      : [{ name: "No Activity", count: 0, amount: 0 }]
                  }
                  margin={{ top: 10, right: 10, left: -18, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0c0f22",
                      border: "1px solid rgba(139, 92, 246, 0.45)",
                      borderRadius: "12px",
                      color: "#f8fafc",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="count" fill="#8b5cf6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        {/* Visualizations Row 2: Donut Status Distribution + Personal Activity Timeline */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-5">
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-white">Status Distribution</h3>
              <p className="text-xs text-slate-400">Claims currently within your personal scope</p>
            </div>
            {data?.statusBreakdown?.length ? (
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="w-48 h-48 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.statusBreakdown}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={44}
                        outerRadius={74}
                        paddingAngle={3}
                      >
                        {data.statusBreakdown.map((_, idx) => (
                          <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0c0f22",
                          border: "1px solid rgba(139, 92, 246, 0.45)",
                          borderRadius: "10px",
                          color: "#f8fafc",
                          fontSize: "12px",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2 text-xs flex-1 min-w-0">
                  {data.statusBreakdown.map((s, idx) => (
                    <div key={s.name} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-slate-300 truncate">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                        />
                        <span className="truncate">{s.name}</span>
                      </span>
                      <strong className="text-white">{s.value}</strong>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 py-12 text-center">No claim activity recorded yet.</p>
            )}
          </Card>

          <Card className="lg:col-span-7 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-white">My Recent Activity Log</h3>
              <p className="text-xs text-slate-400">
                Your latest actions performed inside TripTally
              </p>
            </div>
            <div className="space-y-2.5">
              {!data?.recentLogs?.length ? (
                <p className="text-xs text-slate-400 py-8 text-center">No recent activity yet.</p>
              ) : (
                data.recentLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl bg-white/[0.02] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="h-2 w-2 rounded-full bg-cyan-400 shrink-0" />
                      <span className="font-mono text-cyan-300 font-semibold truncate">
                        {log.action.replace(/_/g, " ")}
                      </span>
                      <span className="text-slate-500">({log.entityType})</span>
                    </div>
                    <span className="text-slate-400 whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
