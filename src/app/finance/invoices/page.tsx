"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, Input, Select } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/claims/StatusBadge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Upload, Receipt, ExternalLink, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";

interface FrozenBatch {
  id: string;
  batchRef: string;
  clientDivision: string;
  totalAmount: number;
  employeeCount: number;
  status: string;
  cycle: { name: string };
}

interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  invoiceAmount: number;
  varianceReason: string | null;
  invoicePdfPath: string | null;
  status: string;
  batch: { id: string; batchRef: string; clientDivision: string; totalAmount: number };
}

export default function FinanceInvoicesPage() {
  const [batches, setBatches] = useState<FrozenBatch[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [batchId, setBatchId] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [invoiceAmount, setInvoiceAmount] = useState("");
  const [varianceReason, setVarianceReason] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const [bRes, iRes] = await Promise.all([fetch("/api/batches"), fetch("/api/invoices")]);
    if (bRes.ok) {
      const frozen = ((await bRes.json()).batches || []).filter(
        (b: FrozenBatch) => b.status === "FROZEN"
      );
      setBatches(frozen);
      if (frozen[0]) {
        setBatchId(frozen[0].id);
        setInvoiceAmount(String(frozen[0].totalAmount));
      }
    }
    if (iRes.ok) setInvoices((await iRes.json()).invoices || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleRaiseInvoice(e: React.FormEvent) {
    e.preventDefault();
    if (!batchId) {
      toast.error("No frozen batch selected.");
      return;
    }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("batchId", batchId);
      fd.append("invoiceNumber", invoiceNumber);
      fd.append("invoiceDate", invoiceDate);
      fd.append("invoiceAmount", invoiceAmount);
      if (varianceReason) fd.append("varianceReason", varianceReason);
      if (pdfFile) fd.append("invoicePdf", pdfFile);

      const res = await fetch("/api/invoices", { method: "POST", body: fd });
      const d = await res.json();
      if (!res.ok) toast.error(d.error || "Failed to raise invoice");
      else {
        toast.success(`Invoice ${invoiceNumber} raised and handed to HR for client sharing!`);
        setInvoiceNumber("");
        setVarianceReason("");
        setPdfFile(null);
        load();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      role="FINANCE"
      title="Invoice Requests & Upload"
      subtitle="Raise invoices against frozen HR-consolidated batches and upload the invoice PDF copy."
    >
      <div className="space-y-6">
        <Card className="border-violet-400/25 space-y-4">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <Receipt className="h-4 w-4 text-cyan-300" /> Raise New Invoice
          </h2>
          {batches.length === 0 ? (
            <p className="text-xs text-slate-400">
              All frozen batches have been invoiced. Waiting for HR TADA Coordinator to freeze the
              next approved batch.
            </p>
          ) : (
            <form onSubmit={handleRaiseInvoice} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Approved Batch *</label>
                <Select
                  value={batchId}
                  onChange={(e) => {
                    setBatchId(e.target.value);
                    const found = batches.find((b) => b.id === e.target.value);
                    if (found) setInvoiceAmount(String(found.totalAmount));
                  }}
                >
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.batchRef} — {b.clientDivision} ({formatCurrency(b.totalAmount)})
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Invoice Number *</label>
                <Input
                  placeholder="INV-2026-001"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value.toUpperCase())}
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Invoice Date *</label>
                <Input
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Invoice Amount (₹) *</label>
                <Input
                  type="number"
                  step="0.01"
                  value={invoiceAmount}
                  onChange={(e) => setInvoiceAmount(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Variance / Tax Note (if any)
                </label>
                <Input
                  placeholder="Optional variance or GST explanation"
                  value={varianceReason}
                  onChange={(e) => setVarianceReason(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Upload Invoice PDF</label>
                <label className="cosmic-input flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs text-slate-300 cursor-pointer">
                  <Upload className="h-4 w-4 text-violet-400" />
                  <span className="truncate">{pdfFile ? pdfFile.name : "Select Invoice PDF"}</span>
                  <input
                    type="file"
                    accept=".pdf"
                    className="hidden"
                    onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
              <div className="md:col-span-3 flex justify-end">
                <Button type="submit" loading={saving}>
                  Save Invoice &amp; Notify HR
                </Button>
              </div>
            </form>
          )}
        </Card>

        <Card>
          <h3 className="text-sm font-semibold text-white mb-4">Raised Invoices</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-2 pr-4">Invoice #</th>
                  <th className="py-2 pr-4">Batch / Client</th>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 text-right">Files</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-white/[0.03]">
                    <td className="py-3 pr-4 font-mono text-xs text-cyan-300 font-bold">
                      {inv.invoiceNumber}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-200">
                      {inv.batch.batchRef} · {inv.batch.clientDivision}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-300">
                      {formatDate(inv.invoiceDate)}
                    </td>
                    <td className="py-3 pr-4 font-bold text-white">
                      {formatCurrency(inv.invoiceAmount)}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={inv.status} />
                    </td>
                    <td className="py-3 text-right space-x-2">
                      <a
                        href={`/api/reports/excel?batchId=${inv.batch.id}`}
                        className="text-xs text-emerald-300 hover:underline inline-flex items-center gap-1"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
                      </a>
                      {inv.invoicePdfPath && (
                        <a
                          href={`/api/invoices/${inv.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-violet-300 hover:underline inline-flex items-center gap-1"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> PDF
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
