"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/claims/StatusBadge";
import { ClaimListItem } from "@/types";
import { formatCurrency, formatDateTime } from "@/lib/utils";

export default function VerifierHistoryPage() {
  const [claims, setClaims] = useState<ClaimListItem[]>([]);

  useEffect(() => {
    fetch("/api/claims")
      .then((r) => (r.ok ? r.json() : { claims: [] }))
      .then((d) => setClaims((d.claims || []).filter((c: ClaimListItem) => c.approvalActions.length > 0)));
  }, []);

  return (
    <AppShell
      role="VERIFIER"
      title="Verification Decision History"
      subtitle="Audit trail of past approvals, returns, rejections, and resubmitted claims."
    >
      <Card>
        <div className="space-y-4">
          {claims.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">No verification actions recorded yet.</p>
          ) : (
            claims.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs text-cyan-300 font-bold">{c.claimRef}</span>
                    <span className="text-sm font-medium text-white">{c.employee.name}</span>
                    <StatusBadge status={c.status} />
                  </div>
                  <span className="text-sm font-bold text-white">{formatCurrency(c.totalAmount)}</span>
                </div>
                <div className="space-y-1.5 pt-2 border-t border-white/5">
                  {c.approvalActions.map((a) => (
                    <div key={a.id} className="text-xs flex flex-wrap items-center justify-between gap-2 text-slate-300">
                      <span>
                        <strong className="text-violet-300">{a.level}</strong> ·{" "}
                        <span className="font-semibold">{a.action}</span> by {a.user.name}: &ldquo;{a.remarks}&rdquo;
                      </span>
                      <span className="text-slate-500">{formatDateTime(a.createdAt)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </AppShell>
  );
}
