"use client";

import React, { useEffect, useState } from "react";
import { ClaimListItem } from "@/types";
import { StatusBadge, FlagBadge } from "./StatusBadge";
import { Button, Input, Select, Textarea } from "@/components/ui/primitives";
import { formatCurrency, formatDate, formatDateTime, safeJsonParse } from "@/lib/utils";
import { REASON_CODES } from "@/lib/constants";
import {
  X,
  FileText,
  Download,
  ExternalLink,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Sparkles,
  AlertTriangle,
  Eye,
  Upload,
  MessageSquare,
  Send,
} from "lucide-react";
import { toast } from "sonner";

interface ChatMessage {
  id: string;
  message: string;
  createdAt: string;
  sender: { id: string; name: string; role: string };
}

export function ClaimDetailModal({
  claim,
  onClose,
  onUpdated,
  canApproveRole,
  canResolveFlags = false,
  canEditOcr = false,
  helperEnabled = false,
  initialTab = "details",
}: {
  claim: ClaimListItem;
  onClose: () => void;
  onUpdated?: () => void;
  canApproveRole?: "VERIFIER" | "HR_TADA_COORDINATOR" | "CLIENT_AUTHORISER" | null;
  canResolveFlags?: boolean;
  canEditOcr?: boolean;
  helperEnabled?: boolean;
  initialTab?: "details" | "messages";
}) {
  const [activeTab, setActiveTab] = useState<"details" | "messages">(initialTab);
  const [previewAttId, setPreviewAttId] = useState<string | null>(
    claim.attachments[0]?.id || null
  );
  const [reasonCode, setReasonCode] = useState<string>("AMOUNT_MISMATCH");
  const [originalNote, setOriginalNote] = useState("");
  const [remarks, setRemarks] = useState("");
  const [helperUsed, setHelperUsed] = useState(false);
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [resolvingFlagId, setResolvingFlagId] = useState<string | null>(null);

  // In-app Messaging state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);

  async function loadMessages() {
    const res = await fetch(`/api/claims/${claim.id}/messages`);
    if (res.ok) {
      const d = await res.json();
      setMessages(d.messages || []);
    }
  }

  useEffect(() => {
    loadMessages();
  }, [claim.id]);

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!newMessage.trim()) return;
    setSendingMsg(true);
    try {
      const res = await fetch(`/api/claims/${claim.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: newMessage.trim() }),
      });
      const d = await res.json();
      if (!res.ok) toast.error(d.error || "Could not send message");
      else {
        setMessages((prev) => [...prev, d.message]);
        setNewMessage("");
      }
    } finally {
      setSendingMsg(false);
    }
  }

  // Inline OCR confirmation state
  const primaryAtt = claim.attachments.find((a) => a.id === previewAttId) || claim.attachments[0];
  const primaryOcr = primaryAtt?.ocrRecord;
  const confirmedInit = safeJsonParse<Record<string, string | number>>(
    primaryOcr?.confirmedValuesJson,
    {}
  );
  const [ocrTotalEdit, setOcrTotalEdit] = useState<string>(
    String(confirmedInit.total ?? primaryOcr?.extractedTotal ?? "")
  );
  const [ocrQtyEdit, setOcrQtyEdit] = useState<string>(
    String(confirmedInit.quantity ?? primaryOcr?.extractedQuantity ?? "")
  );
  const [ocrRateEdit, setOcrRateEdit] = useState<string>(
    String(confirmedInit.rate ?? primaryOcr?.extractedRate ?? "")
  );
  const [ocrVendorEdit, setOcrVendorEdit] = useState<string>(
    String(confirmedInit.vendor ?? primaryOcr?.extractedVendor ?? "")
  );
  const [savingOcr, setSavingOcr] = useState(false);

  // Sync OCR input fields when switching attachment preview tabs
  useEffect(() => {
    const att = claim.attachments.find((a) => a.id === previewAttId) || claim.attachments[0];
    const ocr = att?.ocrRecord;
    const conf = safeJsonParse<Record<string, string | number>>(ocr?.confirmedValuesJson, {});
    setOcrTotalEdit(String(conf.total ?? ocr?.extractedTotal ?? ""));
    setOcrQtyEdit(String(conf.quantity ?? ocr?.extractedQuantity ?? ""));
    setOcrRateEdit(String(conf.rate ?? ocr?.extractedRate ?? ""));
    setOcrVendorEdit(String(conf.vendor ?? ocr?.extractedVendor ?? ""));
  }, [previewAttId, claim.attachments]);

  // NEW WORKFLOW: Employee -> Verifier (L1) -> HR TADA (L2) -> Client Authoriser (L3)
  const canTakeAction =
    (canApproveRole === "VERIFIER" && claim.status === "SUBMITTED") ||
    (canApproveRole === "HR_TADA_COORDINATOR" && claim.status === "VERIFIER_APPROVED") ||
    (canApproveRole === "CLIENT_AUTHORISER" && claim.status === "HR_APPROVED");

  async function handleSuggestWording(action: "REJECTED" | "RETURNED") {
    const baseNote = remarks.trim() || originalNote.trim();
    if (!baseNote) {
      toast.warning("Enter a short note first before requesting wording suggestion.");
      return;
    }
    setSuggesting(true);
    try {
      if (!originalNote) setOriginalNote(baseNote);
      const res = await fetch("/api/approvals/suggest-wording", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: baseNote, reasonCode, action }),
      });
      const data = await res.json();
      if (!res.ok) toast.error(data.error || "Helper unavailable");
      else {
        setRemarks(data.suggestion);
        setHelperUsed(true);
        toast.success("Polite wording suggested — original note preserved.");
      }
    } finally {
      setSuggesting(false);
    }
  }

  async function handleDecision(action: "APPROVED" | "REJECTED" | "RETURNED") {
    if ((action === "REJECTED" || action === "RETURNED") && !remarks.trim()) {
      toast.error("Please enter mandatory remarks before rejecting or returning.");
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("claimId", claim.id);
      fd.append("action", action);
      if (action !== "APPROVED") fd.append("reasonCode", reasonCode);
      fd.append("originalNote", originalNote || remarks || "Approved");
      fd.append("remarks", remarks || "Approved");
      fd.append("helperUsed", String(helperUsed));
      if (evidenceFile) fd.append("evidence", evidenceFile);

      const res = await fetch("/api/approvals", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Action failed");
      } else {
        toast.success(`Claim ${claim.claimRef} marked ${action}`);
        onUpdated?.();
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResolveFlag(flagId: string) {
    setResolvingFlagId(flagId);
    try {
      const res = await fetch(`/api/flags/${flagId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resolutionNote: "Verified against supporting bill and cleared" }),
      });
      if (res.ok) {
        toast.success("Exception flag marked resolved");
        onUpdated?.();
      } else toast.error("Could not resolve flag");
    } finally {
      setResolvingFlagId(null);
    }
  }

  async function handleSaveOcrCorrection() {
    if (!primaryOcr) return;
    setSavingOcr(true);
    try {
      const res = await fetch(`/api/ocr/${primaryOcr.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmedValues: {
            vendor: ocrVendorEdit || primaryOcr.extractedVendor,
            quantity: ocrQtyEdit ? Number(ocrQtyEdit) : primaryOcr.extractedQuantity,
            rate: ocrRateEdit ? Number(ocrRateEdit) : primaryOcr.extractedRate,
            total: ocrTotalEdit ? Number(ocrTotalEdit) : primaryOcr.extractedTotal,
            billDate: primaryOcr.extractedBillDate,
            billNumber: primaryOcr.extractedBillNumber,
            vehicleNumber: primaryOcr.extractedVehicleNumber,
          },
        }),
      });
      if (res.ok) {
        toast.success("Confirmed OCR values saved (original OCR output retained)");
        onUpdated?.();
      } else toast.error("Failed to save OCR confirmation");
    } finally {
      setSavingOcr(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="cosmic-card rounded-3xl w-full max-w-6xl max-h-[92vh] overflow-hidden flex flex-col border border-violet-400/30">
        {/* Header */}
        <div className="px-6 py-4 border-b border-violet-500/20 flex flex-wrap items-center justify-between gap-3 bg-[#0a0d20]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-sm font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-400/30 px-2.5 py-1 rounded-lg">
              {claim.claimRef}
            </span>
            <StatusBadge status={claim.status} />
            <span className="text-sm text-slate-300">
              {claim.employee.name} ({claim.employee.employeeId}) · {claim.employee.clientDivision}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("details")}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === "details"
                  ? "cosmic-btn text-white"
                  : "bg-white/5 text-slate-400 hover:text-white"
              }`}
            >
              Claim &amp; Bills
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("messages")}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                activeTab === "messages"
                  ? "cosmic-btn text-white"
                  : "bg-white/5 text-slate-400 hover:text-white"
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Messages ({messages.length})
            </button>
            <button
              onClick={onClose}
              className="rounded-xl p-2 text-slate-400 hover:text-white hover:bg-white/10 transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        {activeTab === "messages" ? (
          <div className="flex-1 overflow-hidden flex flex-col p-6 gap-4">
            <div className="rounded-2xl border border-violet-400/25 bg-violet-500/[0.06] px-4 py-3 text-xs text-slate-300">
              <strong>In-App Claim Clarification Chat</strong> — Direct communication between{" "}
              <span className="text-cyan-300 font-semibold">{claim.employee.name}</span> and{" "}
              <span className="text-violet-300 font-semibold">
                Verifier / HR / Client Authoriser
              </span>{" "}
              for any unapproved, returned, or pending claim questions.
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1 min-h-[280px]">
              {messages.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  No messages yet. Start a conversation below to clarify missing bills, amounts, or
                  rejection reasons.
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-2xl p-3.5 border max-w-2xl ${
                      m.sender.role === "EMPLOYEE"
                        ? "border-cyan-400/30 bg-cyan-500/10 ml-auto"
                        : "border-violet-400/30 bg-violet-500/10 mr-auto"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 text-[11px] mb-1">
                      <span className="font-semibold text-white">
                        {m.sender.name}{" "}
                        <span className="text-slate-400 font-normal">({m.sender.role})</span>
                      </span>
                      <span className="text-slate-400">{formatDateTime(m.createdAt)}</span>
                    </div>
                    <p className="text-xs text-slate-200 whitespace-pre-wrap">{m.message}</p>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleSendMessage}
              className="flex items-center gap-2 pt-3 border-t border-white/10"
            >
              <Input
                placeholder="Write a message regarding this claim..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
              />
              <Button type="submit" loading={sendingMsg}>
                <Send className="h-4 w-4" /> Send
              </Button>
            </form>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column */}
            <div className="lg:col-span-7 space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3">
                  <p className="text-[11px] text-slate-400">Bill / Travel Date</p>
                  <p className="text-sm font-semibold text-white mt-0.5">
                    {formatDate(claim.travelDate)}
                  </p>
                </div>
                <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3">
                  <p className="text-[11px] text-slate-400">Mode &amp; Distance</p>
                  <p className="text-sm font-semibold text-white mt-0.5">
                    {claim.travelMode} · {claim.claimedDistance} km
                  </p>
                </div>
                <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3">
                  <p className="text-[11px] text-slate-400">Travel + DA</p>
                  <p className="text-sm font-semibold text-slate-200 mt-0.5">
                    {formatCurrency(claim.travelAmount)} + {formatCurrency(claim.dailyAllowance)}
                  </p>
                </div>
                <div className="rounded-xl bg-violet-500/15 border border-violet-400/35 p-3">
                  <p className="text-[11px] text-violet-200">Total Claimed</p>
                  <p className="text-base font-bold text-white mt-0.5">
                    {formatCurrency(claim.totalAmount)}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-white/[0.02] border border-violet-500/15 p-4 space-y-2 text-sm">
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="text-slate-400">Route:</span>
                  <span className="text-white font-medium">
                    {claim.fromLocation} → {claim.toLocation}
                  </span>
                </div>
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="text-slate-400">Purpose:</span>
                  <span className="text-slate-200">{claim.purpose}</span>
                </div>
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="text-slate-400">Cycle &amp; Category:</span>
                  <span className="text-slate-200">
                    {claim.cycle.name} · {claim.claimCategory}
                  </span>
                </div>
                {(claim.openingKm !== null || claim.closingKm !== null) && (
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="text-slate-400">Odometer Readings:</span>
                    <span className="text-cyan-300 font-mono text-xs">
                      Opening {claim.openingKm ?? "—"} km → Closing {claim.closingKm ?? "—"} km
                    </span>
                  </div>
                )}
              </div>

              {claim.flags.length > 0 && (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] p-4 space-y-3">
                  <div className="flex items-center gap-2 text-amber-300 font-semibold text-sm">
                    <AlertTriangle className="h-4 w-4" />
                    Verification Flags ({claim.flags.filter((f) => !f.resolvedAt).length} open)
                  </div>
                  <div className="space-y-2">
                    {claim.flags.map((f) => (
                      <div
                        key={f.id}
                        className="rounded-xl bg-[#090b1a]/80 border border-white/10 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="space-y-1">
                          <FlagBadge
                            flagType={f.flagType}
                            severity={f.severity}
                            resolved={Boolean(f.resolvedAt)}
                          />
                          <p className="text-xs text-slate-300">{f.details}</p>
                        </div>
                        {canResolveFlags && !f.resolvedAt && (
                          <Button
                            size="sm"
                            variant="secondary"
                            loading={resolvingFlagId === f.id}
                            onClick={() => handleResolveFlag(f.id)}
                          >
                            Resolve
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {primaryOcr && (
                <div className="rounded-2xl border border-violet-500/25 bg-violet-500/[0.06] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-violet-200 font-semibold text-sm">
                      <Sparkles className="h-4 w-4 text-cyan-300" />
                      OCR Extracted Values ({primaryAtt?.originalFilename})
                    </div>
                    <span className="text-xs text-slate-400">
                      Conf:{" "}
                      {safeJsonParse<{ overall?: number }>(primaryOcr.confidenceJson, {}).overall ??
                        0}
                      %
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="rounded-lg bg-black/30 p-2">
                      <span className="text-slate-400 block">Vendor</span>
                      <span className="text-white font-medium">
                        {primaryOcr.extractedVendor || "—"}
                      </span>
                    </div>
                    <div className="rounded-lg bg-black/30 p-2">
                      <span className="text-slate-400 block">Bill # / Date</span>
                      <span className="text-white font-medium">
                        {primaryOcr.extractedBillNumber || "—"} ·{" "}
                        {primaryOcr.extractedBillDate || "—"}
                      </span>
                    </div>
                    <div className="rounded-lg bg-black/30 p-2">
                      <span className="text-slate-400 block">Qty × Rate</span>
                      <span className="text-cyan-300 font-medium">
                        {primaryOcr.extractedQuantity ?? "—"} L × ₹{primaryOcr.extractedRate ?? "—"}
                      </span>
                    </div>
                    <div className="rounded-lg bg-black/30 p-2">
                      <span className="text-slate-400 block">Total / Veh</span>
                      <span className="text-white font-medium">
                        {primaryOcr.extractedTotal !== null
                          ? formatCurrency(primaryOcr.extractedTotal)
                          : "—"}{" "}
                        · {primaryOcr.extractedVehicleNumber || "—"}
                      </span>
                    </div>
                  </div>

                  {canEditOcr && (
                    <div className="pt-2 border-t border-violet-500/20 space-y-2">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <Input
                          placeholder="Vendor"
                          value={ocrVendorEdit}
                          onChange={(e) => setOcrVendorEdit(e.target.value)}
                        />
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="Qty (L)"
                          value={ocrQtyEdit}
                          onChange={(e) => setOcrQtyEdit(e.target.value)}
                        />
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="Rate (₹)"
                          value={ocrRateEdit}
                          onChange={(e) => setOcrRateEdit(e.target.value)}
                        />
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="Total (₹)"
                          value={ocrTotalEdit}
                          onChange={(e) => setOcrTotalEdit(e.target.value)}
                        />
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        loading={savingOcr}
                        onClick={handleSaveOcrCorrection}
                      >
                        Save Confirmed OCR Values
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {/* Approval Timeline */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 space-y-3">
                <h4 className="text-sm font-semibold text-white">
                  Approval Trail (Verifier L1 → HR TADA L2 → Client Authoriser L3)
                </h4>
                {claim.approvalActions.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Awaiting Level 1 Verifier review.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {claim.approvalActions.map((act) => (
                      <div
                        key={act.id}
                        className="relative pl-5 border-l-2 border-violet-500/40 space-y-1"
                      >
                        <span className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-violet-400" />
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-white">{act.level}</span>
                          <span
                            className={
                              act.action === "APPROVED"
                                ? "text-emerald-300 font-semibold"
                                : act.action === "REJECTED"
                                ? "text-rose-300 font-semibold"
                                : "text-amber-300 font-semibold"
                            }
                          >
                            {act.action}
                          </span>
                          <span className="text-slate-400">
                            by {act.user.name} · {formatDateTime(act.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-200">{act.remarks}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Decision Action Bar */}
              {canTakeAction && (
                <div className="rounded-2xl border border-violet-400/35 bg-[#0e122b] p-4 space-y-3">
                  <h4 className="text-sm font-semibold text-white">
                    Record {canApproveRole?.replace(/_/g, " ")} Decision
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">
                        Reason Code (for Return / Reject)
                      </label>
                      <Select value={reasonCode} onChange={(e) => setReasonCode(e.target.value)}>
                        {REASON_CODES.map((r) => (
                          <option key={r.code} value={r.code}>
                            {r.label}
                          </option>
                        ))}
                      </Select>
                    </div>
                    {(canApproveRole === "CLIENT_AUTHORISER" ||
                      canApproveRole === "HR_TADA_COORDINATOR") && (
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">
                          Approval Evidence (optional PDF/IMG)
                        </label>
                        <label className="cosmic-input flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-slate-300 cursor-pointer">
                          <Upload className="h-3.5 w-3.5 text-violet-400" />
                          <span className="truncate">
                            {evidenceFile ? evidenceFile.name : "Attach supporting proof"}
                          </span>
                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            className="hidden"
                            onChange={(e) => setEvidenceFile(e.target.files?.[0] || null)}
                          />
                        </label>
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs text-slate-400">
                        Remarks (mandatory for Reject / Return — automatically posted to employee chat)
                      </label>
                      {helperEnabled && (
                        <button
                          type="button"
                          disabled={suggesting}
                          onClick={() => handleSuggestWording("RETURNED")}
                          className="text-xs text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1"
                        >
                          <Sparkles className="h-3 w-3" />
                          {suggesting ? "Polishing..." : "Suggest wording"}
                        </button>
                      )}
                    </div>
                    <Textarea
                      placeholder="Enter verification or authorisation remarks..."
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                    />
                  </div>

                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <Button
                      variant="success"
                      loading={submitting}
                      onClick={() => handleDecision("APPROVED")}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Approve
                    </Button>
                    <Button
                      variant="warning"
                      loading={submitting}
                      onClick={() => handleDecision("RETURNED")}
                    >
                      <RotateCcw className="h-4 w-4" />
                      Send Back / Return
                    </Button>
                    <Button
                      variant="danger"
                      loading={submitting}
                      onClick={() => handleDecision("REJECTED")}
                    >
                      <XCircle className="h-4 w-4" />
                      Reject
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Inline Bill Preview */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Eye className="h-4 w-4 text-violet-400" />
                  Supporting Bills ({claim.attachments.length})
                </h4>
                {primaryAtt && (
                  <div className="flex items-center gap-2">
                    <a
                      href={`/api/attachments/${primaryAtt.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-cyan-300 hover:underline inline-flex items-center gap-1"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Open
                    </a>
                    <a
                      href={`/api/attachments/${primaryAtt.id}?download=1`}
                      className="text-xs text-slate-300 hover:underline inline-flex items-center gap-1"
                    >
                      <Download className="h-3.5 w-3.5" /> Download
                    </a>
                  </div>
                )}
              </div>

              {claim.attachments.length > 1 && (
                <div className="flex flex-wrap gap-1.5">
                  {claim.attachments.map((att) => (
                    <button
                      key={att.id}
                      onClick={() => setPreviewAttId(att.id)}
                      className={`rounded-lg px-2.5 py-1 text-xs border transition ${
                        previewAttId === att.id
                          ? "border-violet-400 bg-violet-500/20 text-white"
                          : "border-white/10 bg-white/5 text-slate-400 hover:text-white"
                      }`}
                    >
                      <FileText className="h-3 w-3 inline mr-1" />
                      {att.originalFilename}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex-1 min-h-[380px] rounded-2xl border border-violet-500/20 bg-[#050611] overflow-hidden flex items-center justify-center">
                {!primaryAtt ? (
                  <p className="text-xs text-slate-500">No attachments available</p>
                ) : primaryAtt.mimeType.startsWith("image/") ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={`/api/attachments/${primaryAtt.id}`}
                    alt={primaryAtt.originalFilename}
                    className="max-h-[540px] w-auto object-contain p-2"
                  />
                ) : (
                  <iframe
                    src={`/api/attachments/${primaryAtt.id}`}
                    title={primaryAtt.originalFilename}
                    className="w-full h-[520px] bg-white"
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
