"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  FileText,
  CheckSquare,
  Users,
  BarChart3,
  Settings,
  Search,
  Bell,
  Calendar,
  TrendingUp,
  CheckCircle2,
  Clock,
  IndianRupee,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { AnimatedCounter, ScrollReveal } from "./animations";

const SIDEBAR_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "claims", label: "Claims", icon: FileText },
  { id: "approvals", label: "Approvals", icon: CheckSquare },
  { id: "employees", label: "Employees", icon: Users },
  { id: "reports", label: "Reports", icon: BarChart3 },
  { id: "settings", label: "Settings", icon: Settings },
];

const MONTHLY_DATA = [
  { month: "Jul", submitted: 48, approved: 42 },
  { month: "Aug", submitted: 62, approved: 56 },
  { month: "Sep", submitted: 55, approved: 51 },
  { month: "Oct", submitted: 78, approved: 71 },
  { month: "Nov", submitted: 92, approved: 84 },
];

const CATEGORY_DATA = [
  { name: "Travel", value: 44, color: "#1B4965" },
  { name: "Fuel", value: 30, color: "#3A6F8F" },
  { name: "Food", value: 16, color: "#62B6CB" },
  { name: "Others", value: 10, color: "#5FA8D3" },
];

const SAMPLE_CLAIMS = [
  { id: "TT-2026-104", employee: "Field Rep A", category: "Fuel & Route", amount: "₹ 1,850", status: "Approved" },
  { id: "TT-2026-105", employee: "Field Rep B", category: "Daily Allowance", amount: "₹ 1,200", status: "Pending L2" },
  { id: "TT-2026-106", employee: "Field Rep C", category: "Intercity Travel", amount: "₹ 3,450", status: "Approved" },
];

export function DashboardShowcase() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [dateRange, setDateRange] = useState("Last 30 Days");

  return (
    <section id="dashboard" className="py-16 lg:py-24 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="text-center max-w-2xl mx-auto mb-12 space-y-3">
          <span className="text-xs font-bold uppercase tracking-widest text-[#62B6CB] dark:text-[#5FA8D3]">
            Product Showcase · Illustrative Sample Data
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1B4965] dark:text-[#E6F4FA]">
            A Real Enterprise Command Center
          </h2>
          <p className="text-sm sm:text-base text-[#3A6F8F] dark:text-[#5FA8D3]/90">
            Monitor claim volume, approval turnaround, and category spend in one cohesive workspace.
          </p>
        </ScrollReveal>

        <motion.div
          initial={{ opacity: 0, y: 28, scale: 0.98 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-[28px] bg-[#FFFFFF] dark:bg-[#123347] border border-[#3A6F8F]/15 dark:border-[#5FA8D3]/20 shadow-[0_32px_80px_-22px_rgba(27,73,101,0.22)] overflow-hidden"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Dashboard Sidebar */}
            <aside className="lg:col-span-3 xl:col-span-2 bg-[#F3FAFD] dark:bg-[#1B4965] border-b lg:border-b-0 lg:border-r border-[#3A6F8F]/12 dark:border-[#5FA8D3]/15 p-4 flex lg:flex-col justify-between gap-4">
              <div className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
                <div className="hidden lg:flex items-center gap-2 px-3 py-2 mb-3">
                  <div className="h-7 w-7 rounded-[8px] bg-[#1B4965] dark:bg-[#5FA8D3] text-[#E6F4FA] dark:text-[#1B4965] flex items-center justify-center text-xs font-extrabold">
                    T
                  </div>
                  <span className="text-sm font-extrabold text-[#1B4965] dark:text-[#E6F4FA]">
                    TripTally
                  </span>
                </div>
                {SIDEBAR_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isSelected = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`shrink-0 flex items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-xs font-semibold transition-all ${
                        isSelected
                          ? "bg-[#1B4965] dark:bg-[#5FA8D3] text-[#E6F4FA] dark:text-[#1B4965] shadow-sm"
                          : "text-[#3A6F8F] dark:text-[#5FA8D3]/80 hover:bg-[#E6F4FA] dark:hover:bg-[#3A6F8F]/40"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="hidden lg:block rounded-[14px] bg-[#E6F4FA] dark:bg-[#1A4460] p-3 text-[11px] text-[#3A6F8F] dark:text-[#5FA8D3]">
                <p className="font-bold text-[#1B4965] dark:text-[#E6F4FA]">Sample Preview</p>
                <p className="mt-0.5">Illustrative metrics shown for demonstration.</p>
              </div>
            </aside>

            {/* Main Dashboard Area */}
            <div className="lg:col-span-9 xl:col-span-10 p-5 sm:p-7 space-y-6 bg-[#FFFFFF] dark:bg-[#123347]">
              {/* Dashboard Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#3A6F8F]/10 dark:border-[#5FA8D3]/15">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#1B4965] dark:text-[#E6F4FA] capitalize">
                    {activeTab} Overview
                  </h3>
                  <p className="text-xs text-[#3A6F8F] dark:text-[#5FA8D3]/80">
                    Welcome back · Cycle 2026-11
                  </p>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <div className="hidden sm:flex items-center gap-2 rounded-[10px] bg-[#F3FAFD] dark:bg-[#183E57] border border-[#3A6F8F]/12 dark:border-[#5FA8D3]/15 px-3 py-1.5 text-xs text-[#3A6F8F] dark:text-[#5FA8D3]">
                    <Search className="h-3.5 w-3.5" />
                    <span>Search claims...</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setDateRange(dateRange === "Last 30 Days" ? "This Quarter" : "Last 30 Days")
                    }
                    className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#F3FAFD] dark:bg-[#183E57] border border-[#3A6F8F]/12 dark:border-[#5FA8D3]/15 px-3 py-1.5 text-xs font-semibold text-[#1B4965] dark:text-[#E6F4FA]"
                  >
                    <Calendar className="h-3.5 w-3.5 text-[#62B6CB]" />
                    {dateRange}
                  </button>
                  <div className="h-8 w-8 rounded-full bg-[#F3FAFD] dark:bg-[#183E57] border border-[#3A6F8F]/12 flex items-center justify-center text-[#3A6F8F] dark:text-[#5FA8D3]">
                    <Bell className="h-4 w-4" />
                  </div>
                  <div className="h-8 w-8 rounded-full bg-[#1B4965] dark:bg-[#5FA8D3] text-[#E6F4FA] dark:text-[#1B4965] flex items-center justify-center text-xs font-bold">
                    HR
                  </div>
                </div>
              </div>

              {/* 4 KPI Cards */}
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5">
                {[
                  {
                    label: "Total Claims",
                    value: 148,
                    prefix: "",
                    icon: FileText,
                    trend: "+12% vs prev",
                  },
                  {
                    label: "Approved",
                    value: 118,
                    prefix: "",
                    icon: CheckCircle2,
                    trend: "80% approval rate",
                  },
                  {
                    label: "Pending Review",
                    value: 30,
                    prefix: "",
                    icon: Clock,
                    trend: "In L1 / HR queue",
                  },
                  {
                    label: "Total Reimbursement",
                    value: 124000,
                    prefix: "₹ ",
                    icon: IndianRupee,
                    trend: "Sample cycle total",
                  },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <div
                      key={kpi.label}
                      className="rounded-[18px] bg-[#F3FAFD] dark:bg-[#183E57] border border-[#3A6F8F]/12 dark:border-[#5FA8D3]/15 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#3A6F8F] dark:text-[#5FA8D3]">
                          {kpi.label}
                        </span>
                        <Icon className="h-4 w-4 text-[#62B6CB]" />
                      </div>
                      <p className="text-xl sm:text-2xl font-extrabold text-[#1B4965] dark:text-[#E6F4FA]">
                        <AnimatedCounter value={kpi.value} prefix={kpi.prefix} />
                      </p>
                      <p className="text-[11px] font-medium text-[#62B6CB] dark:text-[#5FA8D3]/80 inline-flex items-center gap-1">
                        <TrendingUp className="h-3 w-3" /> {kpi.trend}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-8 rounded-[18px] bg-[#F3FAFD] dark:bg-[#183E57] border border-[#3A6F8F]/12 dark:border-[#5FA8D3]/15 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-bold text-[#1B4965] dark:text-[#E6F4FA]">
                      Monthly Claim Overview (Submitted vs Approved)
                    </h4>
                    <span className="text-[10px] text-[#3A6F8F] dark:text-[#5FA8D3]">
                      Illustrative Data
                    </span>
                  </div>
                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={MONTHLY_DATA}>
                        <defs>
                          <linearGradient id="dashSub" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3A6F8F" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#3A6F8F" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="dashApp" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#5FA8D3" stopOpacity={0.45} />
                            <stop offset="95%" stopColor="#5FA8D3" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="month" stroke="#62B6CB" fontSize={11} tickLine={false} axisLine={false} />
                        <YAxis stroke="#62B6CB" fontSize={11} tickLine={false} axisLine={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#1B4965",
                            borderColor: "#3A6F8F",
                            borderRadius: "12px",
                            color: "#E6F4FA",
                            fontSize: "12px",
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="submitted"
                          name="Submitted"
                          stroke="#3A6F8F"
                          strokeWidth={2}
                          fill="url(#dashSub)"
                        />
                        <Area
                          type="monotone"
                          dataKey="approved"
                          name="Approved"
                          stroke="#5FA8D3"
                          strokeWidth={2.5}
                          fill="url(#dashApp)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-4 rounded-[18px] bg-[#F3FAFD] dark:bg-[#183E57] border border-[#3A6F8F]/12 dark:border-[#5FA8D3]/15 p-4 flex flex-col justify-between">
                  <h4 className="text-xs font-bold text-[#1B4965] dark:text-[#E6F4FA] mb-2">
                    By Expense Category
                  </h4>
                  <div className="h-40 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={CATEGORY_DATA}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={38}
                          outerRadius={62}
                          paddingAngle={3}
                        >
                          {CATEGORY_DATA.map((entry) => (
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
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] text-[#3A6F8F] dark:text-[#5FA8D3]">
                    {CATEGORY_DATA.map((c) => (
                      <div key={c.name} className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                        <span>
                          {c.name} ({c.value}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recent Claims Table */}
              <div className="rounded-[18px] bg-[#F3FAFD] dark:bg-[#183E57] border border-[#3A6F8F]/12 dark:border-[#5FA8D3]/15 p-4 overflow-x-auto">
                <h4 className="text-xs font-bold text-[#1B4965] dark:text-[#E6F4FA] mb-3">
                  Recent Claim Activity (Sample)
                </h4>
                <table className="w-full text-left text-xs min-w-[480px]">
                  <thead>
                    <tr className="text-[#3A6F8F] dark:text-[#5FA8D3]/75 border-b border-[#3A6F8F]/12 dark:border-[#5FA8D3]/15">
                      <th className="pb-2 font-semibold">Claim ID</th>
                      <th className="pb-2 font-semibold">Employee</th>
                      <th className="pb-2 font-semibold">Category</th>
                      <th className="pb-2 font-semibold">Amount</th>
                      <th className="pb-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3A6F8F]/10 dark:divide-[#5FA8D3]/10">
                    {SAMPLE_CLAIMS.map((row) => (
                      <tr key={row.id} className="text-[#1B4965] dark:text-[#E6F4FA]">
                        <td className="py-2.5 font-mono text-[11px]">{row.id}</td>
                        <td className="py-2.5 font-medium">{row.employee}</td>
                        <td className="py-2.5 text-[#3A6F8F] dark:text-[#5FA8D3]">{row.category}</td>
                        <td className="py-2.5 font-bold">{row.amount}</td>
                        <td className="py-2.5">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#E6F4FA] dark:bg-[#3A6F8F]/60 text-[#1B4965] dark:text-[#E6F4FA]">
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
