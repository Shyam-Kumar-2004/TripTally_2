"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  UploadCloud,
  ScanLine,
  Eye,
  CheckCircle2,
  BarChart2,
  Wallet,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { ScrollReveal } from "./animations";

const STEPS = [
  {
    num: 1,
    title: "Upload Receipt",
    short: "Snap or drop PDF/image bills",
    icon: UploadCloud,
    detail:
      "Employees upload fuel, toll, lodging, or meal receipts from mobile or desktop — supporting JPG, PNG, and multi-page PDFs.",
    previewLabel: "receipt_hpcl_042.jpg · 420 KB",
    previewStatus: "Uploaded & SHA-256 Verified",
  },
  {
    num: 2,
    title: "Auto Extraction",
    short: "Local OCR reads bill fields",
    icon: ScanLine,
    detail:
      "TripTally's built-in local OCR extracts bill date, vendor name, fuel litres, rate/L, and total amount without external AI exposure.",
    previewLabel: "Vendor: HPCL Highway · ₹1,250",
    previewStatus: "98% OCR Confidence",
  },
  {
    num: 3,
    title: "Review Details",
    short: "Confirm & flag check",
    icon: Eye,
    detail:
      "Submitters review highlighted OCR fields, confirm distance/route details, and resolve any automatic duplicate or policy flags.",
    previewLabel: "Distance: 84 km · Rate Check OK",
    previewStatus: "Ready for Submission",
  },
  {
    num: 4,
    title: "Get Approval",
    short: "L1 Verifier → HR → Client",
    icon: CheckCircle2,
    detail:
      "Claims route strictly through Level 1 Verifier, HR TADA Coordinator, and Client Authoriser with complete audit trails.",
    previewLabel: "L1 Approved → HR Queue",
    previewStatus: "Stage 2 of 3 Complete",
  },
  {
    num: 5,
    title: "Track Status",
    short: "Live cycle & batch updates",
    icon: BarChart2,
    detail:
      "Real-time status badges, instant notifications, and consolidated 10th/25th cycle batching keep everyone aligned.",
    previewLabel: "Cycle: Nov Batch #02",
    previewStatus: "Frozen & Invoiced",
  },
  {
    num: 6,
    title: "Receive Payment",
    short: "Finance closure & archive",
    icon: Wallet,
    detail:
      "Finance records partial or full reimbursements against frozen batches, closing the loop with downloadable PDF & Excel archives.",
    previewLabel: "UTR #TT20261128 · ₹1,250",
    previewStatus: "Settled & Archived",
  },
];

export function WorkflowSection() {
  const [active, setActive] = useState(0);
  const current = STEPS[active];

  return (
    <section id="workflow" className="py-20 lg:py-28 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-xl space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#62B6CB] dark:text-[#5FA8D3]">
              <Sparkles className="h-3.5 w-3.5" /> How It Works
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1B4965] dark:text-[#E6F4FA] tracking-tight">
              A Simple 6-Step Travel Claim Workflow
            </h2>
            <p className="text-sm sm:text-base text-[#3A6F8F] dark:text-[#5FA8D3]/90">
              From upload to reimbursement, made effortless. Click or hover any stage to inspect
              how TripTally automates it.
            </p>
          </div>
          <a
            href="#dashboard"
            className="self-start lg:self-auto rounded-[14px] bg-[#1B4965] dark:bg-[#5FA8D3] px-5 py-2.5 text-xs font-semibold text-[#E6F4FA] dark:text-[#1B4965] inline-flex items-center gap-2 shadow-sm hover:-translate-y-0.5 transition"
          >
            Explore Workflow <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </ScrollReveal>

        {/* Desktop Horizontal Interactive Workflow */}
        <div className="hidden lg:block relative">
          {/* Connecting Progress Track */}
          <div className="absolute top-[54px] left-10 right-10 h-1 bg-[#3A6F8F]/12 dark:bg-[#3A6F8F]/40 rounded-full z-0">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#1B4965] via-[#62B6CB] to-[#5FA8D3] dark:from-[#5FA8D3] dark:to-[#62B6CB]"
              animate={{ width: `${(active / (STEPS.length - 1)) * 100}%` }}
              transition={{ duration: 0.35, ease: "easeOut" }}
            />
          </div>

          <div className="grid grid-cols-6 gap-4 relative z-10">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isActive = idx === active;
              const isPast = idx <= active;
              return (
                <button
                  key={step.num}
                  type="button"
                  onMouseEnter={() => setActive(idx)}
                  onClick={() => setActive(idx)}
                  className={`text-left rounded-[18px] p-4 border transition-all duration-250 ${
                    isActive
                      ? "bg-[#FFFFFF] dark:bg-[#1F5170] border-[#1B4965]/30 dark:border-[#5FA8D3] shadow-[0_18px_40px_-12px_rgba(27,73,101,0.18)] -translate-y-1.5"
                      : "bg-[#F3FAFD]/90 dark:bg-[#183E57]/70 border-[#3A6F8F]/12 dark:border-[#5FA8D3]/15 hover:bg-[#FFFFFF] dark:hover:bg-[#1F5170]"
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className={`h-7 w-7 rounded-full text-xs font-bold flex items-center justify-center transition-colors ${
                        isPast
                          ? "bg-[#1B4965] dark:bg-[#5FA8D3] text-[#E6F4FA] dark:text-[#1B4965]"
                          : "bg-[#E6F4FA] dark:bg-[#3A6F8F]/50 text-[#3A6F8F] dark:text-[#5FA8D3]"
                      }`}
                    >
                      {step.num}
                    </span>
                    <div
                      className={`h-9 w-9 rounded-[10px] flex items-center justify-center transition-colors ${
                        isActive
                          ? "bg-[#E6F4FA] dark:bg-[#1B4965] text-[#1B4965] dark:text-[#5FA8D3]"
                          : "bg-transparent text-[#3A6F8F] dark:text-[#62B6CB]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <h3 className="text-sm font-bold text-[#1B4965] dark:text-[#E6F4FA]">
                    {step.title}
                  </h3>
                  <p className="text-[11px] text-[#3A6F8F] dark:text-[#5FA8D3]/80 mt-1 leading-snug">
                    {step.short}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile / Tablet Vertical Timeline */}
        <div className="lg:hidden space-y-3">
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            const isActive = idx === active;
            return (
              <button
                key={step.num}
                type="button"
                onClick={() => setActive(idx)}
                className={`w-full text-left rounded-[18px] p-4 border flex items-start gap-3.5 transition-all ${
                  isActive
                    ? "bg-[#FFFFFF] dark:bg-[#1F5170] border-[#1B4965]/30 dark:border-[#5FA8D3] shadow-md"
                    : "bg-[#F3FAFD]/90 dark:bg-[#183E57]/70 border-[#3A6F8F]/12 dark:border-[#5FA8D3]/15"
                }`}
              >
                <span className="h-8 w-8 rounded-full bg-[#1B4965] dark:bg-[#5FA8D3] text-[#E6F4FA] dark:text-[#1B4965] text-xs font-bold flex items-center justify-center shrink-0">
                  {step.num}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-[#62B6CB]" />
                    <h3 className="text-sm font-bold text-[#1B4965] dark:text-[#E6F4FA]">
                      {step.title}
                    </h3>
                  </div>
                  <p className="text-xs text-[#3A6F8F] dark:text-[#5FA8D3]/85 mt-1">
                    {isActive ? step.detail : step.short}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Expanded Active Step Detail & Mini UI Preview */}
        <AnimatePresence mode="wait">
          <motion.div
            key={current.num}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
            className="mt-6 rounded-[22px] bg-[#FFFFFF]/90 dark:bg-[#183E57]/90 border border-[#3A6F8F]/12 dark:border-[#5FA8D3]/20 p-5 sm:p-6 shadow-[0_14px_34px_-14px_rgba(27,73,101,0.12)] flex flex-col md:flex-row items-start md:items-center justify-between gap-5"
          >
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#E6F4FA] dark:bg-[#3A6F8F]/60 text-[#1B4965] dark:text-[#5FA8D3]">
                  Step {current.num} · {current.title}
                </span>
              </div>
              <p className="text-sm text-[#3A6F8F] dark:text-[#E6F4FA]/85 leading-relaxed">
                {current.detail}
              </p>
            </div>

            <div className="w-full md:w-auto shrink-0 rounded-[14px] bg-[#F3FAFD] dark:bg-[#1B4965] border border-[#3A6F8F]/12 dark:border-[#5FA8D3]/20 px-4 py-3 flex items-center gap-3">
              <div className="h-9 w-9 rounded-[10px] bg-[#1B4965] dark:bg-[#5FA8D3] text-[#E6F4FA] dark:text-[#1B4965] flex items-center justify-center shrink-0">
                <current.icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#1B4965] dark:text-[#E6F4FA]">
                  {current.previewLabel}
                </p>
                <p className="text-[11px] font-medium text-[#62B6CB] dark:text-[#5FA8D3]">
                  {current.previewStatus}
                </p>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
