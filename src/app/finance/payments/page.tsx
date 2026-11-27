"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, Input } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/claims/StatusBadge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

interface InvoicePaymentRow {
  id: string;
  invoiceNumber: string;
  invoiceAmount: number;
  status: string;
  batch: { batchRef: string; clientDivision: string };
  payments: {
    id: string;
    paymentDate: string;
    amountReceived: number;
    transactionRef: string;
    balance: number;
    status: string;
  }[];
}

export default function FinancePaymentsPage() {
  const [invoices, setInvoices] = useState<InvoicePaymentRow[]>([]);
  const [amountMap, setAmountMap] = useState<Record<string, string>>({});
  const [refMap, setRefMap] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/invoices");
    if (res.ok) setInvoices((await res.json()).invoices || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleRecordPayment(inv: InvoicePaymentRow) {
    const amountReceived = Number(amountMap[inv.id] || 0);
    const transactionRef = (refMap[inv.id] || "").trim();
    if (amountReceived <= 0 || !transactionRef) {
      toast.error("Enter a valid received amount and bank/UTR reference.");
      return;
    }
    setSavingId(inv.id);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId: inv.id,
          paymentDate: new Date().toISOString(),
          amountReceived,
          transactionRef,
        }),
      });
      const d = await res.json();
      if (!res.ok) toast.error(d.error || "Failed");
      else {
        toast.success(`Payment recorded! Invoice status is now ${d.invoiceStatus}.`);
        setAmountMap((p) => ({ ...p, [inv.id]: "" }));
        setRefMap((p) => ({ ...p, [inv.id]: "" }));
        load();
      }
    } finally {
      setSavingId(null);
    }
  }

  return (
    <AppShell
      role="FINANCE"
      title="Payment Tracking & Cycle Closure"
      subtitle="Record received amounts, bank/UTR transaction references, and track remaining balances. Invoices are never marked Paid until settled."
    >
      <div className="space-y-4">
        {invoices.length === 0 ? (
          <Card>
            <p className="text-sm text-slate-400 py-8 text-center">No invoices available yet.</p>
          </Card>
        ) : (
          invoices.map((inv) => {
            const paid = inv.payments.reduce((s, p) => s + p.amountReceived, 0);
            const balance = Math.max(0, Number((inv.invoiceAmount - paid).toFixed(2)));

            return (
              <Card key={inv.id} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-sm font-bold text-cyan-300">
                        {inv.invoiceNumber}
                      </span>
                      <StatusBadge status={inv.status} />
                      <span className="text-xs text-slate-400">
                        {inv.batch.batchRef} · {inv.batch.clientDivision}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Invoice Total: <strong className="text-white">{formatCurrency(inv.invoiceAmount)}</strong>{" "}
                      · Received: <strong className="text-emerald-300">{formatCurrency(paid)}</strong>{" "}
                      · Balance: <strong className="text-amber-300">{formatCurrency(balance)}</strong>
                    </p>
                  </div>
                </div>

                {balance > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                    <Input
                      type="number"
                      step="0.01"
                      placeholder={`Amount (max ₹${balance})`}
                      value={amountMap[inv.id] ?? ""}
                      onChange={(e) => setAmountMap((p) => ({ ...p, [inv.id]: e.target.value }))}
                      className="w-44 py-1.5 text-xs"
                    />
                    <Input
                      placeholder="UTR / Bank Reference #"
                      value={refMap[inv.id] ?? ""}
                      onChange={(e) => setRefMap((p) => ({ ...p, [inv.id]: e.target.value }))}
                      className="w-56 py-1.5 text-xs"
                    />
                    <Button
                      size="sm"
                      variant="success"
                      loading={savingId === inv.id}
                      onClick={() => handleRecordPayment(inv)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Record Payment
                    </Button>
                  </div>
                )}

                {inv.payments.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-white/5 text-xs">
                    {inv.payments.map((p) => (
                      <div key={p.id} className="flex flex-wrap justify-between text-slate-300">
                        <span>
                          {formatDate(p.paymentDate)} · Ref{" "}
                          <strong className="font-mono text-cyan-300">{p.transactionRef}</strong>
                        </span>
                        <span>
                          Received <strong className="text-emerald-300">{formatCurrency(p.amountReceived)}</strong> ·
                          Balance {formatCurrency(p.balance)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })
        )}
      </div>
    </AppShell>
  );
}
