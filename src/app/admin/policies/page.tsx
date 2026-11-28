"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, Input, Select } from "@/components/ui/primitives";
import { formatCurrency } from "@/lib/utils";
import { SlidersHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface RuleRow {
  id: string;
  category: string;
  travelMode: string;
  gradeOrCity: string;
  reimbursementMethod: string;
  ratePerKm: number;
  dailyAllowanceRate: number;
  maxLimit: number;
  distanceTolerancePct: number;
  active: boolean;
}

export default function AdminPoliciesPage() {
  const [rules, setRules] = useState<RuleRow[]>([]);
  const [travelMode, setTravelMode] = useState("Bike");
  const [method, setMethod] = useState("PER_KM");
  const [ratePerKm, setRatePerKm] = useState("3");
  const [da, setDa] = useState("300");
  const [maxLimit, setMaxLimit] = useState("5000");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/admin/rules");
    if (res.ok) setRules((await res.json()).rules || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: "Travel & Fuel",
        travelMode,
        reimbursementMethod: method,
        ratePerKm: Number(ratePerKm),
        dailyAllowanceRate: Number(da),
        maxLimit: Number(maxLimit),
      }),
    });
    if (res.ok) {
      toast.success("Allowance policy created");
      load();
    } else toast.error("Failed to create rule");
  }

  async function handleDelete(rule: RuleRow) {
    if (!confirm(`Delete policy rule for ${rule.travelMode} (${rule.reimbursementMethod})?`)) {
      return;
    }
    setDeletingId(rule.id);
    try {
      const res = await fetch(`/api/admin/rules?id=${encodeURIComponent(rule.id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success(`Deleted ${rule.travelMode} policy rule`);
        load();
      } else {
        const d = await res.json().catch(() => ({}));
        toast.error(d.error || "Failed to delete policy");
      }
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <AppShell
      role="ADMIN"
      title="Allowance Policies & Limits"
      subtitle="Create or delete per-km and actual-bill reimbursement rules, daily allowances, and maximum policy limits."
    >
      <div className="space-y-6">
        <Card>
          <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
            <SlidersHorizontal className="h-4 w-4 text-violet-400" /> Add Policy Rule
          </h3>
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-6 gap-3">
            <Select value={travelMode} onChange={(e) => setTravelMode(e.target.value)}>
              <option value="Bike">Bike</option>
              <option value="Car">Car</option>
              <option value="Public Transport">Public Transport</option>
              <option value="Other">Other</option>
            </Select>
            <Select value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="PER_KM">Per-KM Rate</option>
              <option value="ACTUAL_BILL">Actual Bill</option>
            </Select>
            <Input
              type="number"
              step="0.5"
              placeholder="₹ / KM"
              value={ratePerKm}
              onChange={(e) => setRatePerKm(e.target.value)}
            />
            <Input
              type="number"
              placeholder="Daily Allowance ₹"
              value={da}
              onChange={(e) => setDa(e.target.value)}
            />
            <Input
              type="number"
              placeholder="Max Limit ₹"
              value={maxLimit}
              onChange={(e) => setMaxLimit(e.target.value)}
            />
            <Button type="submit">Add Rule</Button>
          </form>
        </Card>

        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-2 pr-4">Travel Mode</th>
                  <th className="py-2 pr-4">Method</th>
                  <th className="py-2 pr-4">Rate / KM</th>
                  <th className="py-2 pr-4">Daily Allowance</th>
                  <th className="py-2 pr-4">Max Limit</th>
                  <th className="py-2 pr-4">Tolerance</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {rules.map((r) => (
                  <tr key={r.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-4 font-semibold text-white">{r.travelMode}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-cyan-300">
                      {r.reimbursementMethod}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-200">
                      {r.reimbursementMethod === "PER_KM" ? `₹${r.ratePerKm}/km` : "Actual Bill"}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-200">
                      {formatCurrency(r.dailyAllowanceRate)}
                    </td>
                    <td className="py-3 pr-4 font-bold text-white">
                      {formatCurrency(r.maxLimit)}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-300">±{r.distanceTolerancePct}%</td>
                    <td className="py-3 text-right">
                      <Button
                        size="sm"
                        variant="danger"
                        loading={deletingId === r.id}
                        onClick={() => handleDelete(r)}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </Button>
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
