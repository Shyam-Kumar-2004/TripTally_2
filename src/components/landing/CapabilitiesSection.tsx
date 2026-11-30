"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ScanLine,
  GitBranch,
  FileSpreadsheet,
  ShieldCheck,
  ArrowRight,
  Check,
} from "lucide-react";
import { ScrollReveal } from "./animations";

const CAPABILITIES = [
  {
    icon: ScanLine,
    title: "Local OCR & Smart Bill Reading",
    desc: "Process image and PDF receipts completely locally with human-in-the-loop verification.",
    bullets: [
      "Extract date, amount, vendor & bill details",
      "Support image and PDF receipts",
      "Human verification of extracted values",
      "Highlight uncertain OCR fields",
    ],
    badge: "Zero External AI Exposure",
    altBg: false,
  },
  {
    icon: GitBranch,
    title: "Multi-Level Approvals",
    desc: "Enforce strict, tamper-proof sign-off stages tailored to your organization.",
    bullets: [
      "Configurable approval stages",
      "Employee, verifier, HR & client workflows",
      "Complete stage-by-stage audit trail",
      "Role-based access & self-approval block",
    ],
    badge: "L1 → HR → Client",
    altBg: true,
  },
  {
    icon: FileSpreadsheet,
    title: "Reports & Exports",
    desc: "Generate finance-ready documentation packs and cycle summaries in one click.",
    bullets: [
      "Consolidated PDF reports with bill images",
      "Formula-driven Excel (SUM) exports",
      "Monthly & 10th/25th cycle summaries",
      "Downloadable compliance archives",
    ],
    badge: "PDF + XLSX",
    altBg: true,
  },
  {
    icon: ShieldCheck,
    title: "Security & Control",
    desc: "Enterprise safeguards designed for auditable financial operations.",
    bullets: [
      "Secure session authentication & lockouts",
      "Granular role-based permissions",
      "SHA-256 duplicate claim detection",
      "Immutable audit logging & approval controls",
    ],
    badge: "Audit Ready",
    altBg: false,
  },
];

export function CapabilitiesSection() {
  return (
    <section id="capabilities" className="py-16 lg:py-24 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="max-w-2xl mb-12 space-y-3">
          <span className="text-xs font-bold uppercase tracking-widest text-[#62B6CB] dark:text-[#5FA8D3]">
            Core Capabilities
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1B4965] dark:text-[#E6F4FA]">
            Built for Accuracy, Speed &amp; Auditability
          </h2>
          <p className="text-sm sm:text-base text-[#3A6F8F] dark:text-[#5FA8D3]/90">
            Every capability is engineered to eliminate manual reconciliation while keeping full
            financial control.
          </p>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {CAPABILITIES.map((cap, idx) => {
            const Icon = cap.icon;
            return (
              <motion.div
                key={cap.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
                whileHover={{ y: -4 }}
                className={`group rounded-[22px] p-6 sm:p-8 border transition-all duration-300 ${
                  cap.altBg
                    ? "bg-[#F3FAFD] dark:bg-[#183E57] border-[#3A6F8F]/14 dark:border-[#5FA8D3]/20"
                    : "bg-[#FFFFFF] dark:bg-[#163A52] border-[#3A6F8F]/12 dark:border-[#5FA8D3]/16"
                } shadow-[0_14px_38px_-16px_rgba(27,73,101,0.12)] hover:shadow-[0_24px_54px_-16px_rgba(27,73,101,0.2)]`}
              >
                <div className="flex items-start justify-between gap-4 mb-5">
                  <div className="h-12 w-12 rounded-[14px] bg-[#E6F4FA] dark:bg-[#1B4965] border border-[#3A6F8F]/12 dark:border-[#5FA8D3]/25 flex items-center justify-center text-[#1B4965] dark:text-[#5FA8D3] group-hover:scale-105 transition-transform">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-[#E6F4FA] dark:bg-[#3A6F8F]/55 px-3 py-1 text-[11px] font-bold text-[#3A6F8F] dark:text-[#5FA8D3]">
                    {cap.badge}
                  </span>
                </div>

                <h3 className="font-display text-xl font-bold text-[#1B4965] dark:text-[#E6F4FA]">
                  {cap.title}
                </h3>
                <p className="text-sm text-[#3A6F8F] dark:text-[#5FA8D3]/85 mt-2 leading-relaxed">
                  {cap.desc}
                </p>

                <ul className="mt-5 space-y-2.5">
                  {cap.bullets.map((b) => (
                    <li
                      key={b}
                      className="flex items-center gap-2.5 text-xs sm:text-[13px] text-[#1B4965] dark:text-[#E6F4FA]/90 font-medium"
                    >
                      <span className="h-4 w-4 rounded-full bg-[#5FA8D3]/35 dark:bg-[#5FA8D3]/20 text-[#1B4965] dark:text-[#5FA8D3] flex items-center justify-center shrink-0">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                      {b}
                    </li>
                  ))}
                </ul>

                <div className="mt-6 pt-4 border-t border-[#3A6F8F]/10 dark:border-[#5FA8D3]/15">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B4965] dark:text-[#5FA8D3] group-hover:gap-2.5 transition-all"
                  >
                    Learn More <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
