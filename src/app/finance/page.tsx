"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, KpiCard } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/claims/StatusBadge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Receipt, Wallet, CheckCircle2, Layers, ArrowRight } from "lucide-react";

interface BatchItem {
  id: string;
  batchRef: string;
  clientDivision: string;
  totalAmount: number;
  employeeCount: number;
  claimCount: number;
  status: string;
  cycle: { name: string };
}

interface InvoiceItem {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  invoiceAmount: number;
  status: string;
  batch: { batchRef: string; clientDivision: string };
  payments: { amountReceived: number }[];
}

export default function FinanceDashboardPage() {
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);

  useEffect(() => {
    Promise.all([fetch("/api/batches"), fetch("/api/invoices")])
      .then(async ([bRes, iRes]) => {
        if (bRes.ok) setBatches((await bRes.json()).batches || []);
        if (iRes.ok) setInvoices((await iRes.json()).invoices || []);
      })
      .catch(() => {});
  }, []);

  const readyToInvoice = batches.filter((b) => b.status === "FROZEN");
  const totalInvoiced = invoices.reduce((s, i) => s + i.invoiceAmount, 0);
  const totalPaid = invoices.reduce(
    (s, i) => s + i.payments.reduce((ps, p) => ps + p.amountReceived, 0),
    0
  );
  const outstanding = Math.max(0, totalInvoiced - totalPaid);

  return (
    <AppShell
      role="FINANCE"
      title="Finance Team Portal"
      subtitle="View approved HR-frozen batches, raise client invoices with PDF copies, and reconcile payment closures."
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            title="Batches Awaiting Invoice"
            value={readyToInvoice.length}
            subtitle={formatCurrency(readyToInvoice.reduce((s, b) => s + b.totalAmount, 0))}
            icon={<Layers className="h-5 w-5" />}
            accent="violet"
          />
          <KpiCard
            title="Total Invoiced"
            value={formatCurrency(totalInvoiced)}
            subtitle={`${invoices.length} invoice(s) raised`}
            icon={<Receipt className="h-5 w-5" />}
            accent="cyan"
          />
          <KpiCard
            title="Payments Received"
            value={formatCurrency(totalPaid)}
            subtitle="Verified receipts"
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="emerald"
          />
          <KpiCard
            title="Outstanding Balance"
            value={formatCurrency(outstanding)}
            subtitle="Pending client settlement"
            icon={<Wallet className="h-5 w-5" />}
            accent="amber"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Approved Invoice Requests</h3>
              <Link href="/finance/invoices">
                <Button size="sm">
                  Raise Invoice <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
            {readyToInvoice.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                No frozen batches waiting for invoice creation.
              </p>
            ) : (
              <div className="space-y-2.5">
                {readyToInvoice.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-xl border border-violet-500/20 bg-white/[0.02] p-3.5 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-mono text-xs font-bold text-cyan-300">{b.batchRef}</p>
                      <p className="text-xs text-slate-300">
                        {b.clientDivision} · {b.cycle.name} ({b.employeeCount} emp)
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-white">{formatCurrency(b.totalAmount)}</p>
                      <StatusBadge status={b.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Recent Invoices</h3>
              <Link href="/finance/payments">
                <Button size="sm" variant="secondary">
                  Record Payment <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
            {invoices.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No invoices raised yet.</p>
            ) : (
              <div className="space-y-2.5">
                {invoices.slice(0, 6).map((inv) => (
                  <div
                    key={inv.id}
                    className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-mono text-xs font-bold text-white">{inv.invoiceNumber}</p>
                      <p className="text-xs text-slate-400">
                        {inv.batch.clientDivision} · {formatDate(inv.invoiceDate)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-cyan-300">
                        {formatCurrency(inv.invoiceAmount)}
                      </p>
                      <StatusBadge status={inv.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
