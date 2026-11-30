"use client";

import React from "react";
import { motion } from "framer-motion";
import { ScanLine, GitMerge, Activity, FileSpreadsheet } from "lucide-react";

const STRIP_ITEMS = [
  {
    icon: ScanLine,
    title: "Automated OCR",
    desc: "Read bills & receipts locally",
  },
  {
    icon: GitMerge,
    title: "Multi-Level Approvals",
    desc: "Verify → Approve → HR",
  },
  {
    icon: Activity,
    title: "Real-Time Tracking",
    desc: "Know the status always",
  },
  {
    icon: FileSpreadsheet,
    title: "Smart Reports",
    desc: "PDF & Excel exports",
  },
];

export function FeatureStrip() {
  return (
    <div className="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 sm:-mt-14">
      <div className="rounded-[24px] bg-[#FFFFFF]/95 dark:bg-[#1A4460]/95 backdrop-blur-xl border border-[#3A6F8F]/12 dark:border-[#5FA8D3]/20 shadow-[0_20px_50px_-15px_rgba(27,73,101,0.16)] p-3 sm:p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {STRIP_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                whileHover={{ y: -3 }}
                className="group flex items-center gap-3.5 rounded-[16px] px-4 py-3.5 bg-[#F3FAFD]/80 dark:bg-[#1B4965]/65 hover:bg-[#E6F4FA] dark:hover:bg-[#3A6F8F]/50 border border-transparent hover:border-[#3A6F8F]/12 dark:hover:border-[#5FA8D3]/25 transition-all duration-200"
              >
                <div className="h-11 w-11 rounded-[12px] bg-[#FFFFFF] dark:bg-[#1A4460] border border-[#3A6F8F]/12 dark:border-[#5FA8D3]/20 flex items-center justify-center text-[#1B4965] dark:text-[#5FA8D3] shadow-sm group-hover:scale-105 transition-transform">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-[#1B4965] dark:text-[#E6F4FA] truncate">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#3A6F8F] dark:text-[#5FA8D3]/85 truncate mt-0.5">
                    {item.desc}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
