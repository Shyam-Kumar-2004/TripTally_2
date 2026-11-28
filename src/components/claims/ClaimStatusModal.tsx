"use client";

import React from "react";
import { ClaimListItem } from "@/types";
import { StatusBadge } from "./StatusBadge";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import { X, CheckCircle2, Clock, XCircle, RotateCcw, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/primitives";

const STAGES = [
  { key: "SUBMITTED", label: "Employee Submitted", level: "EMPLOYEE" },
  { key: "VERIFIER_APPROVED", label: "Verifier (Level 1)", level: "VERIFIER" },
  { key: "HR_APPROVED", label: "HR TADA Coordinator (Level 2)", level: "HR_COORDINATOR" },
  { key: "CLIENT_APPROVED", label: "Client Authoriser (Level 3)", level: "CLIENT_AUTHORISER" },
  { key: "BATCH_INCLUDED", label: "Batch Frozen", level: "BATCH" },
  { key: "INVOICED", label: "Invoiced by Finance", level: "FINANCE" },
  { key: "PAID", label: "Payment Settled", level: "PAID" },
] as const;

function getStageProgressIndex(status: string): number {
  switch (status) {
    case "SUBMITTED":
      return 0;
    case "VERIFIER_APPROVED":
      return 1;
    case "HR_APPROVED":
      return 2;
    case "CLIENT_APPROVED":
      return 3;
    case "BATCH_INCLUDED":
      return 4;
    case "INVOICED":
      return 5;
    case "PAID":
      return 6;
    case "VERIFIER_REJECTED":
    case "VERIFIER_RETURNED":
      return 1;
    case "HR_REJECTED":
    case "HR_RETURNED":
      return 2;
    case "CLIENT_REJECTED":
    case "CLIENT_RETURNED":
      return 3;
    default:
      return 0;
  }
}

export function ClaimStatusModal({
  claim,
  onClose,
  onOpenChat,
}: {
  claim: ClaimListItem;
  onClose: () => void;
  onOpenChat?: () => void;
}) {
  const activeIdx = getStageProgressIndex(claim.status);
  const isRejected = claim.status.endsWith("_REJECTED");
  const isReturned = claim.status.endsWith("_RETURNED");

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="cosmic-card rounded-3xl w-full max-w-2xl p-6 border border-violet-400/35 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-bold text-cyan-300">{claim.claimRef}</span>
              <StatusBadge status={claim.status} />
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {claim.employee.name} ({claim.employee.employeeId}) · {formatDate(claim.travelDate)} ·{" "}
              <strong className="text-white">{formatCurrency(claim.totalAmount)}</strong>
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Visual Live Approval Stepper */}
        <div className="space-y-3">
          {STAGES.map((stage, idx) => {
            const actionForStage = claim.approvalActions
              .filter((a) => a.level === stage.level)
              .slice(-1)[0];

            let state: "done" | "current" | "rejected" | "returned" | "upcoming" = "upcoming";
            if (idx < activeIdx) state = "done";
            else if (idx === activeIdx) {
              if (isRejected && idx > 0) state = "rejected";
              else if (isReturned && idx > 0) state = "returned";
              else if (idx === 0 || idx === 6) state = "done";
              else state = "done";
            } else if (idx === activeIdx + 1 && !isRejected && !isReturned) {
              state = "current";
            }

            return (
              <div
                key={stage.key}
                className={`rounded-2xl border p-3.5 flex items-start gap-3 ${
                  state === "done"
                    ? "border-emerald-500/30 bg-emerald-500/[0.06]"
                    : state === "current"
                    ? "border-violet-400/45 bg-violet-500/10"
                    : state === "rejected"
                    ? "border-rose-500/40 bg-rose-500/10"
                    : state === "returned"
                    ? "border-amber-500/40 bg-amber-500/10"
                    : "border-white/10 bg-white/[0.02] opacity-60"
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  {state === "done" && <CheckCircle2 className="h-5 w-5 text-emerald-400" />}
                  {state === "current" && <Clock className="h-5 w-5 text-violet-400 animate-pulse" />}
                  {state === "rejected" && <XCircle className="h-5 w-5 text-rose-400" />}
                  {state === "returned" && <RotateCcw className="h-5 w-5 text-amber-400" />}
                  {state === "upcoming" && (
                    <span className="h-5 w-5 rounded-full border border-slate-600 inline-block" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-white">{stage.label}</p>
                    <span className="text-[11px] font-medium text-slate-400">
                      {idx === 0
                        ? formatDateTime(claim.submittedAt)
                        : actionForStage
                        ? formatDateTime(actionForStage.createdAt)
                        : state === "current"
                        ? "In Review Now"
                        : "Waiting"}
                    </span>
                  </div>
                  {idx === 0 && (
                    <p className="text-xs text-slate-400 mt-0.5">
                      {claim.fromLocation} → {claim.toLocation} ({claim.travelMode})
                    </p>
                  )}
                  {actionForStage && (
                    <p className="text-xs text-slate-300 mt-1">
                      <strong>{actionForStage.user.name}</strong>: &ldquo;{actionForStage.remarks}&rdquo;
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-white/10">
          {onOpenChat && (
            <Button variant="secondary" size="sm" onClick={onOpenChat}>
              <MessageSquare className="h-4 w-4" /> Message Verifier / Reviewer
            </Button>
          )}
          <Button size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
