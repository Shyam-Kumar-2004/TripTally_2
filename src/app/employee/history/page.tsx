"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, Input } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/claims/StatusBadge";
import { ClaimDetailModal } from "@/components/claims/ClaimDetailDrawer";
import { ClaimStatusModal } from "@/components/claims/ClaimStatusModal";
import { ClaimListItem } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  Search,
  RotateCcw,
  Eye,
  Upload,
  X,
  Activity,
  MessageSquare,
} from "lucide-react";
import { toast } from "sonner";

export default function EmployeeHistoryPage() {
  const [claims, setClaims] = useState<ClaimListItem[]>([]);
  const [search, setSearch] = useState("");
  const [selectedClaim, setSelectedClaim] = useState<ClaimListItem | null>(null);
  const [modalInitialTab, setModalInitialTab] = useState<"details" | "messages">("details");
  const [statusClaim, setStatusClaim] = useState<ClaimListItem | null>(null);
  const [resubmitClaim, setResubmitClaim] = useState<ClaimListItem | null>(null);
  const [editTravelAmt, setEditTravelAmt] = useState("");
  const [editDa, setEditDa] = useState("");
  const [editDistance, setEditDistance] = useState("");
  const [editPurpose, setEditPurpose] = useState("");
  const [extraFile, setExtraFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const res = await fetch("/api/claims");
    if (res.ok) setClaims((await res.json()).claims || []);
  }

  useEffect(() => {
    load();
  }, []);

  function openResubmit(c: ClaimListItem) {
    setResubmitClaim(c);
    setEditTravelAmt(String(c.travelAmount));
    setEditDa(String(c.dailyAllowance));
    setEditDistance(String(c.claimedDistance));
    setEditPurpose(c.purpose);
    setExtraFile(null);
  }

  async function handleResubmitSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!resubmitClaim) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("travelAmount", editTravelAmt);
      fd.append("dailyAllowance", editDa);
      fd.append("claimedDistance", editDistance);
      fd.append("purpose", editPurpose);
      fd.append("resubmit", "true");
      if (extraFile) fd.append("files", extraFile);

      const res = await fetch(`/api/claims/${resubmitClaim.id}`, {
        method: "PATCH",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) toast.error(data.error || "Resubmission failed");
      else {
        toast.success(`Claim ${resubmitClaim.claimRef} corrected and resubmitted!`);
        setResubmitClaim(null);
        load();
      }
    } finally {
      setSaving(false);
    }
  }

  const filtered = claims.filter((c) => {
    const q = search.toLowerCase();
    return (
      !q ||
      c.claimRef.toLowerCase().includes(q) ||
      c.fromLocation.toLowerCase().includes(q) ||
      c.toLocation.toLowerCase().includes(q) ||
      c.purpose.toLowerCase().includes(q)
    );
  });

  return (
    <AppShell
      role="EMPLOYEE"
      title="My Claim History"
      subtitle="View live claim status, message your verifier if a claim is not approved, and resubmit returned claims."
    >
      <div className="space-y-4 min-w-0">
        <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search by claim ref, route, or purpose..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <span className="text-xs text-slate-400">{filtered.length} claim(s)</span>
        </Card>

        {/* Responsive Card-Table hybrid so sidebar NEVER clips or hides claim details! */}
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <Card>
              <p className="text-sm text-slate-400 py-8 text-center">No claims found.</p>
            </Card>
          ) : (
            filtered.map((c) => {
              const latestAction = c.approvalActions[c.approvalActions.length - 1];
              const isReturned = c.status.endsWith("_RETURNED");
              const isUnapproved =
                !["CLIENT_APPROVED", "BATCH_INCLUDED", "INVOICED", "PAID"].includes(c.status);

              return (
                <Card
                  key={c.id}
                  hover
                  className="p-4 flex flex-col gap-3 border-violet-500/20"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-400/25 px-2 py-0.5 rounded-md">
                          {c.claimRef}
                        </span>
                        <StatusBadge status={c.status} />
                        <span className="text-xs text-slate-400">
                          {formatDate(c.travelDate)} · {c.cycle.name}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-white">
                        {c.fromLocation || c.toLocation
                          ? `${c.fromLocation} → ${c.toLocation}`
                          : c.claimCategory}{" "}
                        <span className="text-xs text-slate-400 font-normal">
                          ({c.travelMode} · {c.claimedDistance} km · {c.attachments.length} bill
                          {c.attachments.length === 1 ? "" : "s"})
                        </span>
                      </p>
                      <p className="text-xs text-slate-400">{c.purpose}</p>
                      {latestAction && (
                        <p className="text-xs text-amber-300/90 mt-1">
                          <strong>{latestAction.level} Note:</strong> {latestAction.remarks}
                        </p>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-lg font-bold text-white">
                        {formatCurrency(c.totalAmount)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Travel {formatCurrency(c.travelAmount)} + DA{" "}
                        {formatCurrency(c.dailyAllowance)}
                      </p>
                    </div>
                  </div>

                  {/* Clean Action Row — always 100% visible without scrolling! */}
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2.5 border-t border-white/10">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setStatusClaim(c)}
                    >
                      <Activity className="h-3.5 w-3.5 text-cyan-400" /> View Claim Status
                    </Button>

                    <Button
                      size="sm"
                      variant={isUnapproved ? "primary" : "secondary"}
                      onClick={() => {
                        setModalInitialTab("messages");
                        setSelectedClaim(c);
                      }}
                    >
                      <MessageSquare className="h-3.5 w-3.5" /> Message Verifier
                    </Button>

                    {isReturned && (
                      <Button size="sm" variant="warning" onClick={() => openResubmit(c)}>
                        <RotateCcw className="h-3.5 w-3.5" /> Resubmit
                      </Button>
                    )}

                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setModalInitialTab("details");
                        setSelectedClaim(c);
                      }}
                    >
                      <Eye className="h-3.5 w-3.5" /> Bills &amp; Details
                    </Button>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>

      {statusClaim && (
        <ClaimStatusModal
          claim={statusClaim}
          onClose={() => setStatusClaim(null)}
          onOpenChat={() => {
            const target = statusClaim;
            setStatusClaim(null);
            setModalInitialTab("messages");
            setSelectedClaim(target);
          }}
        />
      )}

      {selectedClaim && (
        <ClaimDetailModal
          claim={selectedClaim}
          initialTab={modalInitialTab}
          onClose={() => setSelectedClaim(null)}
          onUpdated={load}
          canEditOcr
        />
      )}

      {/* Resubmit Returned Claim Modal */}
      {resubmitClaim && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="cosmic-card rounded-3xl w-full max-w-lg p-6 border border-amber-400/35 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                Correct &amp; Resubmit {resubmitClaim.claimRef}
              </h3>
              <button
                onClick={() => setResubmitClaim(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {resubmitClaim.approvalActions.length > 0 && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 p-3 text-xs text-amber-200">
                <strong>Approver Note:</strong>{" "}
                {resubmitClaim.approvalActions[resubmitClaim.approvalActions.length - 1].remarks}
              </div>
            )}

            <form onSubmit={handleResubmitSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Travel Amount (₹)</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={editTravelAmt}
                    onChange={(e) => setEditTravelAmt(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Daily Allowance (₹)</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={editDa}
                    onChange={(e) => setEditDa(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Claimed Distance (KM)</label>
                <Input
                  type="number"
                  step="0.1"
                  value={editDistance}
                  onChange={(e) => setEditDistance(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Purpose / Clarification</label>
                <Input
                  value={editPurpose}
                  onChange={(e) => setEditPurpose(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Attach Additional / Corrected Bill
                </label>
                <label className="cosmic-input flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-slate-300 cursor-pointer">
                  <Upload className="h-4 w-4 text-violet-400" />
                  <span>{extraFile ? extraFile.name : "Select PDF, JPG, or PNG"}</span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="hidden"
                    onChange={(e) => setExtraFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="secondary" onClick={() => setResubmitClaim(null)}>
                  Cancel
                </Button>
                <Button type="submit" loading={saving}>
                  Save &amp; Resubmit to Verifier
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
