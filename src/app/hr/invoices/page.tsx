"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, Input, Select } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/claims/StatusBadge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Share2, ExternalLink, Receipt } from "lucide-react";
import { toast } from "sonner";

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

export default function HrInvoicesPage() {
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
      } else {
        toast.error("Failed to update sharing details");
      }
    } finally {
      setSavingId(null);
    }
  }

  return (
    <AppShell
      role="HR_TADA_COORDINATOR"
      title="Invoice Tracking & Client Sharing"
      subtitle="Receive Finance-uploaded invoices, share with clients, and track payment balances until closure."
    >
      <Card className="space-y-4">
        {invoices.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <Receipt className="h-8 w-8 text-violet-400 mx-auto" />
            <p className="text-sm text-slate-300">No invoices raised by Finance yet.</p>
            <p className="text-xs text-slate-500">
              Freeze an HR Claim Batch so Finance can raise an invoice against it.
            </p>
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
