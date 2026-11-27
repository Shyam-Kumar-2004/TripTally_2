"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, Input } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/claims/StatusBadge";
import { ClaimDetailModal } from "@/components/claims/ClaimDetailDrawer";
import { ClaimListItem } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Search, RotateCcw, Eye, Upload, X } from "lucide-react";
import { toast } from "sonner";

export default function EmployeeHistoryPage() {
  const [claims, setClaims] = useState<ClaimListItem[]>([]);
  const [search, setSearch] = useState("");
  const [selectedClaim, setSelectedClaim] = useState<ClaimListItem | null>(null);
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
      if (!res.ok) {
        toast.error(data.error || "Resubmission failed");
      } else {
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
      subtitle="Track claim statuses, inspect approver remarks, and correct returned claims."
    >
      <div className="space-y-5">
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
          <span className="text-xs text-slate-400">{filtered.length} claim(s) shown</span>
        </Card>

        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-2.5 pr-4">Claim Ref</th>
                  <th className="py-2.5 pr-4">Cycle</th>
                  <th className="py-2.5 pr-4">Travel Date</th>
                  <th className="py-2.5 pr-4">Route</th>
                  <th className="py-2.5 pr-4">Amount</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Latest Remarks</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.map((c) => {
                  const latestAction = c.approvalActions[c.approvalActions.length - 1];
                  const isReturned = c.status.endsWith("_RETURNED");
                  return (
                    <tr key={c.id} className="hover:bg-white/[0.03]">
                      <td className="py-3 pr-4 font-mono text-xs text-cyan-300 font-semibold">
                        {c.claimRef}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-300 whitespace-nowrap">
                        {c.cycle.name}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-300 whitespace-nowrap">
                        {formatDate(c.travelDate)}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-200 max-w-[180px] truncate">
                        {c.fromLocation} → {c.toLocation}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-white whitespace-nowrap">
                        {formatCurrency(c.totalAmount)}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-400 max-w-[200px] truncate">
                        {latestAction ? latestAction.remarks : "—"}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap space-x-2">
                        {isReturned && (
                          <Button size="sm" variant="warning" onClick={() => openResubmit(c)}>
                            <RotateCcw className="h-3.5 w-3.5" /> Resubmit
                          </Button>
                        )}
                        <Button size="sm" variant="secondary" onClick={() => setSelectedClaim(c)}>
                          <Eye className="h-3.5 w-3.5" /> View
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {selectedClaim && (
        <ClaimDetailModal
          claim={selectedClaim}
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
                  Attach Additional / Corrected Bill (original bill is retained)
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
