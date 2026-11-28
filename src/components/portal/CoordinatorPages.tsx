"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, EmptyState, Input, KpiCard, Select } from "@/components/ui/primitives";
import { StatusBadge, FlagBadge } from "@/components/claims/StatusBadge";
import { ClaimDetailModal } from "@/components/claims/ClaimDetailDrawer";
import { ClaimStatusModal } from "@/components/claims/ClaimStatusModal";
import { TrendChart } from "@/components/shared/TrendChart";
import { ClaimListItem } from "@/types";
import { CLAIM_STATUS_LABELS } from "@/lib/constants";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import {
  Database,
  CheckCircle2,
  AlertTriangle,
  Layers,
  ArrowRight,
  Search,
  Eye,
  ShieldCheck,
  FileCheck2,
  Lock,
  FileSpreadsheet,
  FileText,
  Paperclip,
  Download,
  Share2,
  ExternalLink,
  Receipt,
  CheckSquare,
  Clock,
  Activity,
  MessageSquare,
  User,
} from "lucide-react";
import { toast } from "sonner";

type CoordinatorRole = "HR_TADA_COORDINATOR" | "CLIENT_AUTHORISER";

function getRoleMeta(role: CoordinatorRole) {
  const isHr = role === "HR_TADA_COORDINATOR";
  return {
    basePath: isHr ? "/hr" : "/client-authoriser",
    levelLabel: isHr ? "HR TADA Coordinator (Level 2)" : "Client Authoriser (Level 3)",
    pendingStatus: isHr ? "VERIFIER_APPROVED" : "HR_APPROVED",
    pendingTitle: isHr
      ? "Pending HR Review (Level 2 — Verifier Approved)"
      : "Pending Client Authorisation (Level 3 — HR Approved)",
    subtitle: isHr
      ? "Review L1-verified claims, coordinate batches, download separate Details & Attachments PDF/Excel packs, and track client invoices."
      : "Authorise L2 HR-approved claims, coordinate batches, download separate Details & Attachments PDF/Excel packs, and track invoices.",
  };
}

/* ──────────────────────────────────────────────────────────
   1. SHARED DASHBOARD (Identical layout & telemetry for HR & Client Authoriser)
────────────────────────────────────────────────────────── */
export function CoordinatorDashboardView({ role }: { role: CoordinatorRole }) {
  const meta = getRoleMeta(role);
  const [claims, setClaims] = useState<ClaimListItem[]>([]);
  const [stats, setStats] = useState({
    totalClaims: 0,
    totalAmount: 0,
    verifierApprovedCount: 0,
    hrApprovedCount: 0,
    clientApprovedCount: 0,
    returnedCount: 0,
    openFlagsCount: 0,
    batchCount: 0,
    myApprovalsTotal: 0,
    myApprovedCount: 0,
    myHandledAmount: 0,
    myMessagesCount: 0,
  });
  const [trend, setTrend] = useState<{ date: string; amount: number; count: number }[]>([]);
  const [cycleName, setCycleName] = useState("—");
  const [selected, setSelected] = useState<ClaimListItem | null>(null);
  const [modalTab, setModalTab] = useState<"details" | "messages">("details");
  const [statusClaim, setStatusClaim] = useState<ClaimListItem | null>(null);
  const [helperEnabled, setHelperEnabled] = useState(false);

  async function load() {
    const [cRes, sRes, setRes] = await Promise.all([
      fetch("/api/claims"),
      fetch("/api/dashboard/stats"),
      fetch("/api/admin/settings"),
    ]);
    if (cRes.ok) setClaims((await cRes.json()).claims || []);
    if (sRes.ok) {
      const d = await sRes.json();
      setStats(d.stats);
      setTrend(d.trend || []);
      setCycleName(d.openCycle?.name || "No Open Cycle");
    }
    if (setRes.ok) {
      setHelperEnabled((await setRes.json()).settings?.rejection_helper_enabled === "true");
    }
  }

  useEffect(() => {
    load();
  }, []);

  const myQueue = claims.filter((c) => c.status === meta.pendingStatus);
  const readyForBatch = claims.filter((c) => c.status === "CLIENT_APPROVED" && !c.batch);

  return (
    <AppShell role={role} title={`${meta.levelLabel} Dashboard`} subtitle={meta.subtitle}>
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            title="Pending My Approval"
            value={myQueue.length}
            subtitle={formatCurrency(myQueue.reduce((s, c) => s + c.totalAmount, 0))}
            icon={<Clock className="h-5 w-5" />}
            accent="violet"
          />
          <KpiCard
            title="My Total Decisions"
            value={stats.myApprovalsTotal}
            subtitle={formatCurrency(stats.myHandledAmount)}
            icon={<Database className="h-5 w-5" />}
            accent="cyan"
          />
          <KpiCard
            title="Approved by Me"
            value={stats.myApprovedCount}
            subtitle={`${readyForBatch.length} batch-ready claims`}
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="emerald"
          />
          <KpiCard
            title="My Frozen Batches"
            value={stats.batchCount}
            subtitle={`Cycle: ${cycleName}`}
            icon={<AlertTriangle className="h-5 w-5" />}
            accent="amber"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-semibold text-white">Organisation TADA Trend</h3>
                <p className="text-xs text-slate-400">
                  Workflow: Employee → Verifier (L1) → HR TADA (L2) → Client Authoriser (L3)
                </p>
              </div>
              <div className="flex gap-2">
                <Link href={`${meta.basePath}/exports`}>
                  <Button size="sm" variant="secondary">
                    PDF / Excel Packs
                  </Button>
                </Link>
                <Link href={`${meta.basePath}/batches`}>
                  <Button size="sm">
                    Claim Batches <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </div>
            <TrendChart data={trend} />
          </Card>

          <Card className="lg:col-span-4 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-white">Pipeline Stage Summary</h3>
              <div className="space-y-2 text-xs">
                <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3 flex justify-between">
                  <span className="text-slate-300">L1 Verifier Approved (Waiting HR)</span>
                  <strong className="text-cyan-300">{stats.verifierApprovedCount}</strong>
                </div>
                <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3 flex justify-between">
                  <span className="text-slate-300">L2 HR Approved (Waiting Client)</span>
                  <strong className="text-violet-300">{stats.hrApprovedCount}</strong>
                </div>
                <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3 flex justify-between">
                  <span className="text-slate-300">L3 Client Approved (Batch Ready)</span>
                  <strong className="text-emerald-300">{stats.clientApprovedCount}</strong>
                </div>
                <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3 flex justify-between">
                  <span className="text-slate-300">Returned / Rejected</span>
                  <strong className="text-amber-300">{stats.returnedCount}</strong>
                </div>
              </div>
            </div>
            <Link href={`${meta.basePath}/claims`} className="block">
              <Button variant="secondary" className="w-full" size="sm">
                Open All TADA Claims Archive <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </Card>
        </div>

        {/* Active Approval Queue for this Role */}
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-white">{meta.pendingTitle}</h2>
              <p className="text-xs text-slate-400">
                Inspect supporting bills, resolve flags, chat with submitter, and record your decision.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-2 pr-4">Claim Ref</th>
                  <th className="py-2 pr-4">Employee</th>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Route / Mode</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Flags</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {myQueue.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-xs text-slate-400">
                      No claims waiting in your approval queue right now.
                    </td>
                  </tr>
                ) : (
                  myQueue.map((c) => (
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
                        <p className="max-w-[180px] truncate">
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
                          <span className="text-xs text-emerald-400">Clean</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {c.flags.slice(0, 2).map((f) => (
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
                      <td className="py-3 text-right whitespace-nowrap space-x-1.5">
                        <Button size="sm" variant="secondary" onClick={() => setStatusClaim(c)}>
                          <Activity className="h-3.5 w-3.5 text-cyan-400" /> Status
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => {
                            setModalTab("details");
                            setSelected(c);
                          }}
                        >
                          <Eye className="h-3.5 w-3.5" /> Review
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

      {statusClaim && (
        <ClaimStatusModal
          claim={statusClaim}
          onClose={() => setStatusClaim(null)}
          onOpenChat={() => {
            const t = statusClaim;
            setStatusClaim(null);
            setModalTab("messages");
            setSelected(t);
          }}
        />
      )}

      {selected && (
        <ClaimDetailModal
          claim={selected}
          initialTab={modalTab}
          onClose={() => setSelected(null)}
          onUpdated={load}
          canApproveRole={role}
          canResolveFlags
          canEditOcr
          helperEnabled={helperEnabled}
        />
      )}
    </AppShell>
  );
}

/* ──────────────────────────────────────────────────────────
   2. ALL TADA CLAIMS (Saved Archive for both HR & Client Authoriser)
────────────────────────────────────────────────────────── */
export function CoordinatorClaimsView({ role }: { role: CoordinatorRole }) {
  const [claims, setClaims] = useState<ClaimListItem[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [clientFilter, setClientFilter] = useState("ALL");
  const [selected, setSelected] = useState<ClaimListItem | null>(null);
  const [modalTab, setModalTab] = useState<"details" | "messages">("details");
  const [statusClaim, setStatusClaim] = useState<ClaimListItem | null>(null);

  async function load() {
    const res = await fetch("/api/claims");
    if (res.ok) setClaims((await res.json()).claims || []);
  }

  useEffect(() => {
    load();
  }, []);

  const clients = Array.from(new Set(claims.map((c) => c.employee.clientDivision)));
  const filtered = claims.filter((c) => {
    if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
    if (clientFilter !== "ALL" && c.employee.clientDivision !== clientFilter) return false;
    const q = search.toLowerCase();
    return (
      !q ||
      c.claimRef.toLowerCase().includes(q) ||
      c.employee.name.toLowerCase().includes(q) ||
      c.employee.employeeId.toLowerCase().includes(q) ||
      c.purpose.toLowerCase().includes(q)
    );
  });

  return (
    <AppShell
      role={role}
      title="All TADA Claims Archive"
      subtitle="Complete saved visibility of every user's claims across all cycles and approval stages."
    >
      <div className="space-y-5">
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative min-w-[220px] flex-1 max-w-sm">
              <Search className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Search ref, employee, ID, purpose..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="w-40">
              <Select value={clientFilter} onChange={(e) => setClientFilter(e.target.value)}>
                <option value="ALL">All Clients</option>
                {clients.map((cl) => (
                  <option key={cl} value={cl}>
                    {cl}
                  </option>
                ))}
              </Select>
            </div>
            <div className="w-56">
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="ALL">All Statuses</option>
                {Object.entries(CLAIM_STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
            {filtered.length} Claim(s) ·{" "}
            {formatCurrency(filtered.reduce((s, c) => s + c.totalAmount, 0))}
          </span>
        </Card>

        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-2.5 pr-4">Claim Ref</th>
                  <th className="py-2.5 pr-4">Employee</th>
                  <th className="py-2.5 pr-4">Client / Cycle</th>
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Amount</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-white/[0.03]">
                    <td className="py-3 pr-4 font-mono text-xs text-cyan-300 font-semibold">
                      {c.claimRef}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="text-xs font-medium text-white">{c.employee.name}</p>
                      <p className="text-[11px] text-slate-400">{c.employee.employeeId}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-300">
                      {c.employee.clientDivision} · {c.cycle.name}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-300 whitespace-nowrap">
                      {formatDate(c.travelDate)}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-white whitespace-nowrap">
                      {formatCurrency(c.totalAmount)}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="py-3 text-right whitespace-nowrap space-x-1.5">
                      <Button size="sm" variant="secondary" onClick={() => setStatusClaim(c)}>
                        <Activity className="h-3.5 w-3.5 text-cyan-400" /> Status
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setModalTab("messages");
                          setSelected(c);
                        }}
                      >
                        <MessageSquare className="h-3.5 w-3.5" /> Chat
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          setModalTab("details");
                          setSelected(c);
                        }}
                      >
                        <Eye className="h-3.5 w-3.5" /> Inspect
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
            setSelected(t);
          }}
        />
      )}

      {selected && (
        <ClaimDetailModal
          claim={selected}
          initialTab={modalTab}
          onClose={() => setSelected(null)}
          onUpdated={load}
          canApproveRole={role}
          canResolveFlags
          canEditOcr
        />
      )}
    </AppShell>
  );
}

/* ──────────────────────────────────────────────────────────
   3. MISSING DOCS VIEW
────────────────────────────────────────────────────────── */
export function CoordinatorMissingDocsView({ role }: { role: CoordinatorRole }) {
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
            c.flags.some(
              (f) => f.flagType === "MISSING_DOCUMENT" || f.flagType === "LOW_OCR_CONFIDENCE"
            )
        )
      );
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <AppShell
      role={role}
      title="Missing & Unclear Documents"
      subtitle="Claims lacking supporting bills, travel sheets, or flagged with low OCR legibility."
    >
      {claims.length === 0 ? (
        <EmptyState
          icon={<FileCheck2 className="h-7 w-7 text-emerald-400" />}
          title="100% Supporting Document Coverage"
          description="Every submitted claim currently has valid supporting bills attached."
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
          canApproveRole={role}
          canResolveFlags
        />
      )}
    </AppShell>
  );
}

/* ──────────────────────────────────────────────────────────
   4. DUPLICATE CLAIMS VIEW
────────────────────────────────────────────────────────── */
export function CoordinatorDuplicatesView({ role }: { role: CoordinatorRole }) {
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
      role={role}
      title="Duplicate Bill & Claim Detection"
      subtitle="Automatic SHA-256 file hash matches and repeat claim warnings."
    >
      {claims.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="h-7 w-7 text-emerald-400" />}
          title="No Duplicate Bills Detected"
          description="SHA-256 cryptographic hashing and bill-date uniqueness checks found zero duplicates."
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
                      <td className="py-3 pr-4 text-xs max-w-xs">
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
          canApproveRole={role}
          canResolveFlags
        />
      )}
    </AppShell>
  );
}

/* ──────────────────────────────────────────────────────────
   5. CLAIM BATCHES VIEW
────────────────────────────────────────────────────────── */
interface BatchItem {
  id: string;
  batchRef: string;
  clientDivision: string;
  totalAmount: number;
  employeeCount: number;
  claimCount: number;
  status: string;
  frozenAt: string | null;
  cycle: { id: string; name: string };
}

export function CoordinatorBatchesView({ role }: { role: CoordinatorRole }) {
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
      fetch("/api/claims?queue=batch-ready"),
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
      toast.error("Select at least one fully approved claim (L1 → L2 → L3) to consolidate.");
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
        toast.success(`Batch ${d.batch.batchRef} created!`);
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
      toast.warning(`Enter verified manual total (${b.totalAmount.toFixed(2)}) before freezing.`);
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
      if (!res.ok) toast.error(d.error || "Cannot freeze batch");
      else {
        toast.success(`Batch ${b.batchRef} FROZEN for Finance invoicing!`);
        load();
      }
    } finally {
      setFreezingId(null);
    }
  }

  return (
    <AppShell
      role={role}
      title="Claim Batch Consolidation & Freeze"
      subtitle="Consolidate fully approved claims (L1 Verifier → L2 HR → L3 Client Authoriser), reconcile totals, and freeze for Finance."
    >
      <div className="space-y-6">
        <Card className="space-y-4 border-violet-400/25">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                <Layers className="h-4 w-4 text-cyan-300" />
                Eligible Fully-Approved Claims ({filteredEligible.length})
              </h2>
              <p className="text-xs text-slate-400">
                Claims that completed Verifier (L1), HR TADA (L2), and Client Authoriser (L3).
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
                  <th className="py-2 pr-4">Amount</th>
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
                      <span className="font-mono text-sm font-bold text-cyan-300">{b.batchRef}</span>
                      <StatusBadge status={b.status} />
                      <span className="text-xs text-slate-300">
                        {b.clientDivision} · {b.cycle.name}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      {b.claimCount} claim(s) · {b.employeeCount} employee(s) · Total:{" "}
                      <strong className="text-white">{formatCurrency(b.totalAmount)}</strong>
                      {b.frozenAt ? ` · Frozen ${formatDateTime(b.frozenAt)}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`/api/reports/pdf?batchId=${b.id}&type=details&download=1`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/30 bg-violet-500/10 px-3 py-2 text-xs text-violet-200 hover:bg-violet-500/20"
                    >
                      <FileText className="h-3.5 w-3.5" /> Details PDF
                    </a>
                    <a
                      href={`/api/reports/pdf?batchId=${b.id}&type=attachments&download=1`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-200 hover:bg-cyan-500/20"
                    >
                      <Paperclip className="h-3.5 w-3.5" /> Attachments PDF
                    </a>
                    <a
                      href={`/api/reports/excel?batchId=${b.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 hover:bg-emerald-500/20"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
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
                          className="w-36 py-1.5 text-xs"
                        />
                        <Button
                          size="sm"
                          loading={freezingId === b.id}
                          onClick={() => handleFreeze(b)}
                        >
                          <Lock className="h-3.5 w-3.5" /> Freeze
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

/* ──────────────────────────────────────────────────────────
   6. BULK & INDIVIDUAL PDF (SEPARATE DETAILS + ATTACHMENTS) & EXCEL PACKS
────────────────────────────────────────────────────────── */
export function CoordinatorExportsView({ role }: { role: CoordinatorRole }) {
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [employees, setEmployees] = useState<
    { id: string; employeeId: string; name: string; clientDivision: string; _count: { claims: number } }[]
  >([]);
  const [cycles, setCycles] = useState<{ id: string; name: string }[]>([]);

  // Bulk filters
  const [bulkCycleId, setBulkCycleId] = useState("ALL");
  const [bulkClient, setBulkClient] = useState("ALL");

  // Individual Employee filters
  const [selectedEmpId, setSelectedEmpId] = useState("");
  const [empCycleId, setEmpCycleId] = useState("ALL");

  useEffect(() => {
    Promise.all([
      fetch("/api/batches").then((r) => (r.ok ? r.json() : { batches: [] })),
      fetch("/api/employees").then((r) => (r.ok ? r.json() : { employees: [] })),
      fetch("/api/cycles").then((r) => (r.ok ? r.json() : { cycles: [] })),
    ]).then(([b, e, c]) => {
      setBatches(b.batches || []);
      setEmployees(e.employees || []);
      if (e.employees?.[0]) setSelectedEmpId(e.employees[0].id);
      setCycles(c.cycles || []);
    });
  }, []);

  const clients = Array.from(new Set(employees.map((e) => e.clientDivision)));
  const bulkParams = `mode=bulk&cycleId=${encodeURIComponent(bulkCycleId)}&clientDivision=${encodeURIComponent(bulkClient)}`;
  const empParams = `employeeId=${encodeURIComponent(selectedEmpId)}&cycleId=${encodeURIComponent(empCycleId)}`;

  return (
    <AppShell
      role={role}
      title="PDF Packs & Formula Excel Exports (Bulk & Individual)"
      subtitle="Download Claim Details and Supporting Attachments as SEPARATE PDF documents, plus formula Excel workbooks — in bulk or per individual employee."
    >
      <div className="space-y-6">
        {/* SECTION 1 & 2: Bulk Export + Individual Employee Export side-by-side */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* BULK DOWNLOAD CARD */}
          <Card className="border-violet-400/30 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-xl bg-violet-500/20 border border-violet-400/35 flex items-center justify-center text-violet-300">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">Bulk Employee Claims Export</h2>
                <p className="text-xs text-slate-400">
                  Export all claims for a cycle / client — Claim Details &amp; Attachments in separate PDFs.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Claim Cycle</label>
                <Select value={bulkCycleId} onChange={(e) => setBulkCycleId(e.target.value)}>
                  <option value="ALL">All Claim Cycles</option>
                  {cycles.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Client / Division</label>
                <Select value={bulkClient} onChange={(e) => setBulkClient(e.target.value)}>
                  <option value="ALL">All Clients</option>
                  {clients.map((cl) => (
                    <option key={cl} value={cl}>
                      {cl}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <a
                href={`/api/reports/pdf?${bulkParams}&type=details&download=1`}
                className="cosmic-btn rounded-xl px-3 py-2.5 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5"
              >
                <FileText className="h-4 w-4 shrink-0" /> Claim Details PDF
              </a>
              <a
                href={`/api/reports/pdf?${bulkParams}&type=attachments&download=1`}
                className="rounded-xl border border-cyan-400/35 bg-cyan-500/15 hover:bg-cyan-500/25 px-3 py-2.5 text-xs font-semibold text-cyan-200 inline-flex items-center justify-center gap-1.5 transition"
              >
                <Paperclip className="h-4 w-4 shrink-0" /> Attachments PDF
              </a>
              <a
                href={`/api/reports/excel?${bulkParams}`}
                className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 hover:bg-emerald-500/25 px-3 py-2.5 text-xs font-semibold text-emerald-200 inline-flex items-center justify-center gap-1.5 transition"
              >
                <FileSpreadsheet className="h-4 w-4 shrink-0" /> Bulk Excel
              </a>
            </div>
          </Card>

          {/* INDIVIDUAL EMPLOYEE DOWNLOAD CARD */}
          <Card className="border-cyan-400/30 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-xl bg-cyan-500/20 border border-cyan-400/35 flex items-center justify-center text-cyan-300">
                <User className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">Individual Employee Export</h2>
                <p className="text-xs text-slate-400">
                  Download separate Claim Details PDF, Attachments PDF &amp; Excel for one specific employee.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Select Employee</label>
                <Select value={selectedEmpId} onChange={(e) => setSelectedEmpId(e.target.value)}>
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.employeeId} — {e.name} ({e._count.claims})
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Claim Cycle</label>
                <Select value={empCycleId} onChange={(e) => setEmpCycleId(e.target.value)}>
                  <option value="ALL">All Claim Cycles</option>
                  {cycles.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <a
                href={selectedEmpId ? `/api/reports/pdf?${empParams}&type=details&download=1` : "#"}
                className="cosmic-btn rounded-xl px-3 py-2.5 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5"
              >
                <FileText className="h-4 w-4 shrink-0" /> Claim Details PDF
              </a>
              <a
                href={
                  selectedEmpId ? `/api/reports/pdf?${empParams}&type=attachments&download=1` : "#"
                }
                className="rounded-xl border border-cyan-400/35 bg-cyan-500/15 hover:bg-cyan-500/25 px-3 py-2.5 text-xs font-semibold text-cyan-200 inline-flex items-center justify-center gap-1.5 transition"
              >
                <Paperclip className="h-4 w-4 shrink-0" /> Attachments PDF
              </a>
              <a
                href={selectedEmpId ? `/api/reports/excel?${empParams}` : "#"}
                className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 hover:bg-emerald-500/25 px-3 py-2.5 text-xs font-semibold text-emerald-200 inline-flex items-center justify-center gap-1.5 transition"
              >
                <FileSpreadsheet className="h-4 w-4 shrink-0" /> Employee Excel
              </a>
            </div>
          </Card>
        </div>

        {/* SECTION 3: Consolidated Batch Packs */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-white">Consolidated Claim Batches</h3>
          {batches.length === 0 ? (
            <Card>
              <p className="text-xs text-slate-400 py-6 text-center">
                No consolidated batches yet. You can still use Bulk or Individual Employee exports above at any time.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {batches.map((b) => (
                <Card key={b.id} hover className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-mono text-sm font-bold text-cyan-300">
                        {b.batchRef}
                      </span>
                      <h4 className="text-sm font-semibold text-white mt-0.5">
                        {b.clientDivision} — {b.cycle.name}
                      </h4>
                    </div>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="text-xs text-slate-400">
                    {b.claimCount} claim(s) · {b.employeeCount} employee(s) ·{" "}
                    <strong className="text-white">{formatCurrency(b.totalAmount)}</strong>
                  </p>
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10">
                    <a
                      href={`/api/reports/pdf?batchId=${b.id}&type=details&download=1`}
                      className="cosmic-btn rounded-xl px-2.5 py-2 text-[11px] font-semibold text-white inline-flex items-center justify-center gap-1"
                    >
                      <FileText className="h-3.5 w-3.5" /> Details PDF
                    </a>
                    <a
                      href={`/api/reports/pdf?batchId=${b.id}&type=attachments&download=1`}
                      className="rounded-xl border border-cyan-400/35 bg-cyan-500/15 hover:bg-cyan-500/25 px-2.5 py-2 text-[11px] font-semibold text-cyan-200 inline-flex items-center justify-center gap-1"
                    >
                      <Paperclip className="h-3.5 w-3.5" /> Bills PDF
                    </a>
                    <a
                      href={`/api/reports/excel?batchId=${b.id}`}
                      className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 hover:bg-emerald-500/25 px-2.5 py-2 text-[11px] font-semibold text-emerald-200 inline-flex items-center justify-center gap-1"
                    >
                      <Download className="h-3.5 w-3.5" /> Excel
                    </a>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

/* ──────────────────────────────────────────────────────────
   7. INVOICE TRACKING VIEW
────────────────────────────────────────────────────────── */
interface InvoiceItem {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  invoiceAmount: number;
  invoicePdfPath: string | null;
  sharedWithClientAt: string | null;
  sharingMethod: string | null;
  sharingRecipient: string | null;
  status: string;
  batch: { batchRef: string; clientDivision: string; cycle: { name: string } };
  payments: { id: string; amountReceived: number; balance: number; transactionRef: string }[];
}

export function CoordinatorInvoicesView({ role }: { role: CoordinatorRole }) {
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [shareRecipient, setShareRecipient] = useState<Record<string, string>>({});
  const [shareMethod, setShareMethod] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/invoices");
    if (res.ok) setInvoices((await res.json()).invoices || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleRecordShare(inv: InvoiceItem) {
    setSavingId(inv.id);
    try {
      const res = await fetch(`/api/invoices/${inv.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sharingMethod: shareMethod[inv.id] || "Email",
          sharingRecipient: shareRecipient[inv.id] || `${inv.batch.clientDivision} Accounts`,
        }),
      });
      if (res.ok) {
        toast.success(`Recorded client sharing for invoice ${inv.invoiceNumber}`);
        load();
      } else toast.error("Failed to update sharing details");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <AppShell
      role={role}
      title="Invoice Tracking & Client Sharing"
      subtitle="Track Finance-uploaded invoices, record client sharing, and monitor payment settlement."
    >
      <Card className="space-y-4">
        {invoices.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <Receipt className="h-8 w-8 text-violet-400 mx-auto" />
            <p className="text-sm text-slate-300">No invoices raised by Finance yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {invoices.map((inv) => {
              const paidTotal = inv.payments.reduce((s, p) => s + p.amountReceived, 0);
              const balance = Math.max(0, inv.invoiceAmount - paidTotal);
              return (
                <div
                  key={inv.id}
                  className="rounded-2xl border border-violet-500/20 bg-white/[0.02] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-sm font-bold text-cyan-300">
                          {inv.invoiceNumber}
                        </span>
                        <StatusBadge status={inv.status} />
                        <span className="text-xs text-slate-400">
                          Batch {inv.batch.batchRef} · {inv.batch.clientDivision}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Date: {formatDate(inv.invoiceDate)} · Amount:{" "}
                        <strong className="text-white">{formatCurrency(inv.invoiceAmount)}</strong>{" "}
                        · Paid: <strong className="text-emerald-300">{formatCurrency(paidTotal)}</strong>{" "}
                        · Balance: <strong className="text-amber-300">{formatCurrency(balance)}</strong>
                      </p>
                    </div>
                    {inv.invoicePdfPath && (
                      <a
                        href={`/api/invoices/${inv.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/30 bg-violet-500/10 px-3 py-2 text-xs text-violet-200"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> View Invoice PDF
                      </a>
                    )}
                  </div>

                  {inv.sharedWithClientAt ? (
                    <div className="rounded-xl bg-sky-500/10 border border-sky-400/25 px-3 py-2 text-xs text-sky-200">
                      ✓ Shared with <strong>{inv.sharingRecipient}</strong> via{" "}
                      <strong>{inv.sharingMethod}</strong> on {formatDate(inv.sharedWithClientAt)}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                      <Input
                        placeholder="Client recipient email / name"
                        value={shareRecipient[inv.id] ?? ""}
                        onChange={(e) =>
                          setShareRecipient((p) => ({ ...p, [inv.id]: e.target.value }))
                        }
                        className="w-60 py-1.5 text-xs"
                      />
                      <Select
                        value={shareMethod[inv.id] || "Email"}
                        onChange={(e) =>
                          setShareMethod((p) => ({ ...p, [inv.id]: e.target.value }))
                        }
                        className="w-36 py-1.5 text-xs"
                      >
                        <option value="Email">Email</option>
                        <option value="Client Portal">Client Portal</option>
                        <option value="Courier">Courier</option>
                      </Select>
                      <Button
                        size="sm"
                        loading={savingId === inv.id}
                        onClick={() => handleRecordShare(inv)}
                      >
                        <Share2 className="h-3.5 w-3.5" /> Record Client Sharing
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </AppShell>
  );
}
