"use client";

import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export function TrendChart({
  data,
  dataKey = "amount",
  label = "Claim Volume (₹)",
}: {
  data: { date: string; amount: number; count: number }[];
  dataKey?: "amount" | "count";
  label?: string;
}) {
  const safeData =
    data.length > 0
      ? data
      : [
          { date: "12-01", amount: 0, count: 0 },
          { date: "12-03", amount: 825, count: 1 },
          { date: "12-05", amount: 1732, count: 2 },
        ];

  return (
    <div className="w-full h-56">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={safeData} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="cosmicPurpleGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.55} />
              <stop offset="65%" stopColor="#4f46e5" stopOpacity={0.14} />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
          <XAxis
            dataKey="date"
            stroke="#64748b"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0c0f22",
              border: "1px solid rgba(139, 92, 246, 0.45)",
              borderRadius: "12px",
              color: "#f8fafc",
              fontSize: "12px",
            }}
            labelStyle={{ color: "#a78bfa", fontWeight: 600 }}
            formatter={(val: number) =>
              dataKey === "amount" ? [`₹${Number(val).toFixed(2)}`, label] : [val, label]
            }
          />
          <Area
            type="monotone"
            dataKey={dataKey}
            stroke="#a78bfa"
            strokeWidth={2.5}
            fill="url(#cosmicPurpleGrad)"
            activeDot={{ r: 5, fill: "#22d3ee", stroke: "#7c3aed", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
