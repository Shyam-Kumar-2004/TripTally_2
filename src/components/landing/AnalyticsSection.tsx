"use client";

import React, { useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Clock, CheckCircle2, AlertCircle } from "lucide-react";
import { ScrollReveal } from "./animations";

type RangeKey = "7d" | "30d" | "90d" | "year";

const FILTER_DATA: Record<
  RangeKey,
  {
    label: string;
    volume: { period: string; claims: number; reimbursement: number }[];
    categories: { name: string; value: number; color: string }[];
    turnaround: string;
    approvedRate: string;
    pendingCount: number;
  }
> = {
  "7d": {
    label: "7 Days",
    volume: [
      { period: "Mon", claims: 14, reimbursement: 18500 },
      { period: "Tue", claims: 22, reimbursement: 27400 },
      { period: "Wed", claims: 19, reimbursement: 23100 },
      { period: "Thu", claims: 28, reimbursement: 35200 },
      { period: "Fri", claims: 25, reimbursement: 31800 },
    ],
    categories: [
      { name: "Fuel", value: 42, color: "#1B4965" },
      { name: "Travel", value: 31, color: "#3A6F8F" },
      { name: "Daily Allowance", value: 19, color: "#62B6CB" },
      { name: "Lodging", value: 8, color: "#5FA8D3" },
    ],
    turnaround: "18 hrs avg",
    approvedRate: "86%",
    pendingCount: 14,
  },
  "30d": {
    label: "30 Days",
    volume: [
      { period: "Wk 1", claims: 52, reimbursement: 68000 },
      { period: "Wk 2", claims: 68, reimbursement: 84500 },
      { period: "Wk 3", claims: 61, reimbursement: 79200 },
      { period: "Wk 4", claims: 84, reimbursement: 109400 },
    ],
    categories: [
      { name: "Fuel", value: 38, color: "#1B4965" },
      { name: "Travel", value: 34, color: "#3A6F8F" },
      { name: "Daily Allowance", value: 18, color: "#62B6CB" },
      { name: "Lodging", value: 10, color: "#5FA8D3" },
    ],
    turnaround: "22 hrs avg",
    approvedRate: "82%",
    pendingCount: 30,
  },
  "90d": {
    label: "90 Days",
    volume: [
      { period: "Month 1", claims: 210, reimbursement: 274000 },
      { period: "Month 2", claims: 245, reimbursement: 318000 },
      { period: "Month 3", claims: 278, reimbursement: 362000 },
    ],
    categories: [
      { name: "Fuel", value: 36, color: "#1B4965" },
      { name: "Travel", value: 35, color: "#3A6F8F" },
      { name: "Daily Allowance", value: 17, color: "#62B6CB" },
      { name: "Lodging", value: 12, color: "#5FA8D3" },
    ],
    turnaround: "24 hrs avg",
    approvedRate: "84%",
    pendingCount: 42,
  },
  year: {
    label: "This Year",
    volume: [
      { period: "Q1", claims: 640, reimbursement: 820000 },
      { period: "Q2", claims: 715, reimbursement: 935000 },
      { period: "Q3", claims: 790, reimbursement: 1040000 },
      { period: "Q4", claims: 860, reimbursement: 1125000 },
    ],
    categories: [
      { name: "Fuel", value: 35, color: "#1B4965" },
      { name: "Travel", value: 37, color: "#3A6F8F" },
      { name: "Daily Allowance", value: 16, color: "#62B6CB" },
      { name: "Lodging", value: 12, color: "#5FA8D3" },
    ],
    turnaround: "21 hrs avg",
    approvedRate: "85%",
    pendingCount: 54,
  },
};

export function AnalyticsSection() {
  const [range, setRange] = useState<RangeKey>("30d");
  const current = FILTER_DATA[range];

  return (
    <section id="analytics" className="py-16 lg:py-24 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-xl space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#62B6CB] dark:text-[#5FA8D3]">
              Interactive Analytics · Illustrative Data
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1B4965] dark:text-[#E6F4FA]">
              Complete Visibility. Smarter Decisions.
            </h2>
            <p className="text-sm sm:text-base text-[#3A6F8F] dark:text-[#5FA8D3]/90">
              Filter claim volume, reimbursement totals, and turnaround metrics across any timeframe.
            </p>
          </div>

          {/* Interactive Time Filters */}
          <div className="inline-flex rounded-[14px] bg-[#F3FAFD] dark:bg-[#183E57] border border-[#3A6F8F]/15 dark:border-[#5FA8D3]/20 p-1 self-start lg:self-auto">
            {(Object.keys(FILTER_DATA) as RangeKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setRange(key)}
                className={`rounded-[10px] px-3.5 py-2 text-xs font-semibold transition-all ${
                  range === key
                    ? "bg-[#1B4965] dark:bg-[#5FA8D3] text-[#E6F4FA] dark:text-[#1B4965] shadow-sm"
                    : "text-[#3A6F8F] dark:text-[#5FA8D3] hover:text-[#1B4965] dark:hover:text-[#E6F4FA]"
                }`}
              >
                {FILTER_DATA[key].label}
              </button>
            ))}
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Volume & Reimbursement Chart */}
          <div className="lg:col-span-7 rounded-[22px] bg-[#FFFFFF] dark:bg-[#183E57] border border-[#3A6F8F]/12 dark:border-[#5FA8D3]/18 p-6 shadow-[0_16px_44px_-18px_rgba(27,73,101,0.12)]">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#1B4965] dark:text-[#E6F4FA]">
                  Claim Volume &amp; Reimbursement ({current.label})
                </h3>
                <p className="text-xs text-[#3A6F8F] dark:text-[#5FA8D3]/80">
                  Illustrative sample trend across selected window
                </p>
              </div>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={current.volume}>
                  <XAxis dataKey="period" stroke="#62B6CB" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#62B6CB" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1B4965",
                      borderColor: "#3A6F8F",
                      borderRadius: "12px",
                      color: "#E6F4FA",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="claims" name="Claims" fill="#3A6F8F" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Right Column: Category Pie + Turnaround & Pending vs Approved */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="rounded-[22px] bg-[#FFFFFF] dark:bg-[#183E57] border border-[#3A6F8F]/12 dark:border-[#5FA8D3]/18 p-6 shadow-[0_16px_44px_-18px_rgba(27,73,101,0.12)]">
              <h3 className="text-sm font-bold text-[#1B4965] dark:text-[#E6F4FA] mb-3">
                Expense Category Distribution
              </h3>
              <div className="grid grid-cols-2 items-center gap-4">
                <div className="h-36">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={current.categories}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={32}
                        outerRadius={56}
                        paddingAngle={3}
                      >
                        {current.categories.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#1B4965",
                          borderColor: "#3A6F8F",
                          borderRadius: "10px",
                          color: "#E6F4FA",
                          fontSize: "12px",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2 text-xs">
                  {current.categories.map((cat) => (
                    <div key={cat.name} className="flex items-center justify-between text-[#3A6F8F] dark:text-[#5FA8D3]">
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                        {cat.name}
                      </span>
                      <span className="font-bold text-[#1B4965] dark:text-[#E6F4FA]">{cat.value}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-[18px] bg-[#F3FAFD] dark:bg-[#183E57] border border-[#3A6F8F]/12 dark:border-[#5FA8D3]/18 p-4">
                <Clock className="h-4 w-4 text-[#62B6CB] mb-2" />
                <p className="text-base font-extrabold text-[#1B4965] dark:text-[#E6F4FA]">
                  {current.turnaround}
                </p>
                <p className="text-[11px] text-[#3A6F8F] dark:text-[#5FA8D3]/80">Turnaround</p>
              </div>
              <div className="rounded-[18px] bg-[#F3FAFD] dark:bg-[#183E57] border border-[#3A6F8F]/12 dark:border-[#5FA8D3]/18 p-4">
                <CheckCircle2 className="h-4 w-4 text-[#62B6CB] mb-2" />
                <p className="text-base font-extrabold text-[#1B4965] dark:text-[#E6F4FA]">
                  {current.approvedRate}
                </p>
                <p className="text-[11px] text-[#3A6F8F] dark:text-[#5FA8D3]/80">Approved</p>
              </div>
              <div className="rounded-[18px] bg-[#F3FAFD] dark:bg-[#183E57] border border-[#3A6F8F]/12 dark:border-[#5FA8D3]/18 p-4">
                <AlertCircle className="h-4 w-4 text-[#62B6CB] mb-2" />
                <p className="text-base font-extrabold text-[#1B4965] dark:text-[#E6F4FA]">
                  {current.pendingCount}
                </p>
                <p className="text-[11px] text-[#3A6F8F] dark:text-[#5FA8D3]/80">Pending</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
