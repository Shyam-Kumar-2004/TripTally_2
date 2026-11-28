"use client";

import { CLAIM_STATUS_LABELS, FLAG_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    DRAFT: "bg-slate-500/20 text-slate-300 border-slate-500/30",
    SUBMITTED: "bg-sky-500/20 text-sky-300 border-sky-400/35",
    VERIFIER_APPROVED: "bg-indigo-500/20 text-indigo-300 border-indigo-400/35",
    CLIENT_APPROVED: "bg-violet-500/25 text-violet-200 border-violet-400/40",
    HR_APPROVED: "bg-emerald-500/20 text-emerald-300 border-emerald-400/35",
    BATCH_INCLUDED: "bg-purple-500/25 text-purple-200 border-purple-400/40",
    INVOICED: "bg-cyan-500/20 text-cyan-200 border-cyan-400/35",
    PAID: "bg-emerald-500/25 text-emerald-200 border-emerald-400/50",
    VERIFIER_REJECTED: "bg-rose-500/20 text-rose-300 border-rose-400/40",
    CLIENT_REJECTED: "bg-rose-500/20 text-rose-300 border-rose-400/40",
    HR_REJECTED: "bg-rose-500/20 text-rose-300 border-rose-400/40",
    VERIFIER_RETURNED: "bg-amber-500/20 text-amber-300 border-amber-400/40",
    CLIENT_RETURNED: "bg-amber-500/20 text-amber-300 border-amber-400/40",
    HR_RETURNED: "bg-amber-500/20 text-amber-300 border-amber-400/40",
    OPEN: "bg-emerald-500/20 text-emerald-300 border-emerald-400/40",
    SCHEDULED: "bg-sky-500/20 text-sky-300 border-sky-400/35",
    CLOSED: "bg-slate-500/20 text-slate-300 border-slate-500/30",
    FROZEN: "bg-violet-500/25 text-violet-200 border-violet-400/45",
    PENDING: "bg-amber-500/20 text-amber-300 border-amber-400/40",
    SHARED: "bg-sky-500/20 text-sky-300 border-sky-400/35",
    PARTIAL: "bg-indigo-500/20 text-indigo-300 border-indigo-400/40",
    DISPUTED: "bg-rose-500/20 text-rose-300 border-rose-400/40",
  };

  const dotStyles: Record<string, string> = {
    SUBMITTED: "bg-sky-400",
    VERIFIER_APPROVED: "bg-indigo-400",
    CLIENT_APPROVED: "bg-violet-400",
    HR_APPROVED: "bg-emerald-400",
    PAID: "bg-emerald-400",
    OPEN: "bg-emerald-400",
    VERIFIER_REJECTED: "bg-rose-400",
    CLIENT_REJECTED: "bg-rose-400",
    HR_REJECTED: "bg-rose-400",
    DISPUTED: "bg-rose-400",
    VERIFIER_RETURNED: "bg-amber-400",
    CLIENT_RETURNED: "bg-amber-400",
    HR_RETURNED: "bg-amber-400",
    PENDING: "bg-amber-400",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap",
        styles[status] || "bg-slate-500/20 text-slate-300 border-slate-500/30"
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", dotStyles[status] || "bg-violet-400")} />
      {CLAIM_STATUS_LABELS[status] || status}
    </span>
  );
}

export function FlagBadge({
  flagType,
  severity,
  resolved,
}: {
  flagType: string;
  severity: string;
  resolved?: boolean;
}) {
  if (resolved) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-300">
        ✓ {FLAG_LABELS[flagType] || flagType}
      </span>
    );
  }
  const color =
    severity === "HIGH"
      ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
      : severity === "MEDIUM"
      ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
      : "border-sky-500/40 bg-sky-500/15 text-sky-300";
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium", color)}>
      ⚠ {FLAG_LABELS[flagType] || flagType}
    </span>
  );
}
