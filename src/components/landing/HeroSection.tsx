"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Play,
  MapPin,
  Check,
  X,
  Receipt,
  ScanLine,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { FloatingElement, ParallaxElement } from "./animations";

export function HeroSection() {
  const [demoOpen, setDemoOpen] = useState(false);

  return (
    <section
      id="home"
      className="relative pt-28 pb-24 lg:pt-36 lg:pb-32 overflow-hidden bg-gradient-to-b from-[#E6F4FA] via-[#EDF7FC] to-[#F3FAFD] dark:from-[#1B4965] dark:via-[#163A52] dark:to-[#1B4965]"
    >
      {/* Layered Ambient Mauve & Dusty Rose Background Shapes */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-24 w-[540px] h-[540px] rounded-full bg-[#5FA8D3]/30 dark:bg-[#62B6CB]/15 blur-[110px]" />
        <div className="absolute top-12 right-0 w-[680px] h-[620px] rounded-full bg-[#62B6CB]/22 dark:bg-[#3A6F8F]/35 blur-[130px]" />
        {/* Sweeping architectural wave */}
        <svg
          className="absolute right-0 top-0 h-full w-full lg:w-[62%] opacity-60 dark:opacity-25"
          viewBox="0 0 900 700"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M220 0C310 140 120 320 280 480C410 610 690 540 900 680V0H220Z"
            fill="url(#hero-wave)"
          />
          <defs>
            <linearGradient id="hero-wave" x1="200" y1="0" x2="900" y2="700" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#5FA8D3" stopOpacity="0.28" />
              <stop offset="55%" stopColor="#62B6CB" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#3A6F8F" stopOpacity="0.16" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Content Column */}
          <div className="lg:col-span-5 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="inline-flex items-center gap-2 rounded-full border border-[#3A6F8F]/15 dark:border-[#5FA8D3]/25 bg-[#FFFFFF]/80 dark:bg-[#3A6F8F]/35 px-3.5 py-1.5 text-xs font-semibold text-[#3A6F8F] dark:text-[#5FA8D3] shadow-sm"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#62B6CB] dark:text-[#5FA8D3]" />
              Enterprise Travel &amp; Daily Allowance Platform
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.08 }}
              className="font-display text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.08] text-[#1B4965] dark:text-[#E6F4FA]"
            >
              Travel. Claim. Track.
              <span className="block mt-1.5 bg-gradient-to-r from-[#62B6CB] via-[#5FA8D3] to-[#5FA8D3] dark:from-[#5FA8D3] dark:via-[#BEE9E8] dark:to-[#62B6CB] bg-clip-text text-transparent">
                All in One Place.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16 }}
              className="text-base sm:text-[17px] text-[#3A6F8F] dark:text-[#E6F4FA]/80 leading-relaxed max-w-lg"
            >
              TripTally automates your travel and daily allowance process — from claim submission
              to approval and payment.
            </motion.p>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.24 }}
              className="flex flex-wrap items-center gap-3.5 pt-1"
            >
              <Link
                href="/login"
                className="group relative overflow-hidden rounded-[14px] bg-[#1B4965] dark:bg-[#5FA8D3] px-6 py-3.5 text-sm font-semibold text-[#E6F4FA] dark:text-[#1B4965] inline-flex items-center gap-2 shadow-[0_14px_30px_-10px_rgba(27,73,101,0.5)] hover:-translate-y-0.5 transition-all duration-200"
              >
                <span className="relative z-10 inline-flex items-center gap-2">
                  Get Started Free
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>

              <button
                type="button"
                onClick={() => setDemoOpen(true)}
                className="rounded-[14px] border border-[#3A6F8F]/20 dark:border-[#5FA8D3]/30 bg-[#FFFFFF]/85 dark:bg-[#3A6F8F]/30 hover:bg-[#FFFFFF] dark:hover:bg-[#3A6F8F]/50 px-5 py-3.5 text-sm font-semibold text-[#1B4965] dark:text-[#E6F4FA] inline-flex items-center gap-2.5 shadow-sm transition-all duration-200 hover:-translate-y-0.5"
              >
                <span className="h-6 w-6 rounded-full bg-[#1B4965]/10 dark:bg-[#5FA8D3]/20 flex items-center justify-center">
                  <Play className="h-3 w-3 fill-current ml-0.5" />
                </span>
                Watch Demo
              </button>
            </motion.div>

            {/* Trust Indicator */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.34 }}
              className="flex items-center gap-3 pt-2"
            >
              <div className="flex -space-x-2.5">
                {[
                  { initials: "AK", bg: "bg-[#1B4965] text-[#E6F4FA]" },
                  { initials: "PS", bg: "bg-[#3A6F8F] text-[#E6F4FA]" },
                  { initials: "RM", bg: "bg-[#62B6CB] text-[#FFFFFF]" },
                  { initials: "SK", bg: "bg-[#5FA8D3] text-[#1B4965]" },
                ].map((av) => (
                  <div
                    key={av.initials}
                    className={`h-8 w-8 rounded-full ${av.bg} border-2 border-[#F3FAFD] dark:border-[#1B4965] flex items-center justify-center text-[10px] font-bold shadow-sm`}
                  >
                    {av.initials}
                  </div>
                ))}
              </div>
              <p className="text-xs font-medium text-[#3A6F8F] dark:text-[#5FA8D3]">
                Built for smarter employee travel management.
              </p>
            </motion.div>
          </div>

          {/* Right Cinematic Travel Illustration Composition */}
          <div className="lg:col-span-7 relative">
            <div className="relative rounded-[28px] overflow-hidden border border-[#3A6F8F]/15 dark:border-[#5FA8D3]/20 bg-gradient-to-br from-[#CAE9FF] via-[#F3FAFD] to-[#BEE9E8] dark:from-[#1B4965] dark:via-[#1B4965] dark:to-[#215575] p-5 sm:p-8 shadow-[0_30px_70px_-20px_rgba(27,73,101,0.22)]">
              {/* Subtle Sky / Horizon Glow */}
              <div className="pointer-events-none absolute -top-20 left-1/3 w-72 h-72 rounded-full bg-[#5FA8D3]/40 dark:bg-[#5FA8D3]/15 blur-[70px]" />

              {/* City Skyline with subtle Parallax */}
              <ParallaxElement offset={14} className="relative z-0">
                <svg
                  viewBox="0 0 640 220"
                  className="w-full h-36 sm:h-44 opacity-55 dark:opacity-35"
                  fill="none"
                  aria-hidden="true"
                >
                  <g fill="currentColor" className="text-[#62B6CB] dark:text-[#3A6F8F]">
                    <rect x="24" y="90" width="38" height="130" rx="4" />
                    <rect x="70" y="60" width="44" height="160" rx="4" />
                    <rect x="124" y="110" width="32" height="110" rx="4" />
                    <rect x="166" y="42" width="50" height="178" rx="4" />
                    <rect x="228" y="85" width="36" height="135" rx="4" />
                    <rect x="380" y="72" width="46" height="148" rx="4" />
                    <rect x="436" y="32" width="54" height="188" rx="4" />
                    <rect x="502" y="64" width="42" height="156" rx="4" />
                    <rect x="554" y="96" width="52" height="124" rx="4" />
                  </g>
                  {/* City window accents */}
                  <g fill="#E6F4FA" fillOpacity="0.45">
                    <rect x="178" y="58" width="8" height="10" rx="1" />
                    <rect x="194" y="58" width="8" height="10" rx="1" />
                    <rect x="178" y="78" width="8" height="10" rx="1" />
                    <rect x="194" y="78" width="8" height="10" rx="1" />
                    <rect x="448" y="48" width="10" height="12" rx="1" />
                    <rect x="466" y="48" width="10" height="12" rx="1" />
                    <rect x="448" y="70" width="10" height="12" rx="1" />
                    <rect x="466" y="70" width="10" height="12" rx="1" />
                  </g>
                </svg>
              </ParallaxElement>

              {/* Scenic Urban Highway & Self-Drawing Travel Route */}
              <div className="relative z-10 -mt-12 sm:-mt-14">
                <svg viewBox="0 0 640 160" className="w-full h-32 sm:h-40" fill="none">
                  {/* Highway Asphalt Ribbon */}
                  <path
                    d="M-20 135 C 140 120, 260 65, 420 92 C 520 110, 590 78, 660 62 L 660 165 L -20 165 Z"
                    fill="#1B4965"
                    fillOpacity="0.88"
                  />
                  {/* Highway Edge Glow */}
                  <path
                    d="M-20 135 C 140 120, 260 65, 420 92 C 520 110, 590 78, 660 62"
                    stroke="#5FA8D3"
                    strokeWidth="2.5"
                    strokeOpacity="0.7"
                  />
                  {/* Animated Dashed Route Line */}
                  <motion.path
                    d="M 10 148 C 160 132, 270 82, 420 108 C 515 124, 580 95, 640 78"
                    stroke="#E6F4FA"
                    strokeWidth="2.5"
                    strokeDasharray="10 10"
                    strokeLinecap="round"
                    initial={{ pathLength: 0, opacity: 0.3 }}
                    animate={{ pathLength: 1, opacity: 0.9 }}
                    transition={{ duration: 1.5, ease: "easeInOut" }}
                  />
                </svg>

                {/* Animated Modern Motorcycle + Rider */}
                <motion.div
                  initial={{ x: -90, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ duration: 1.1, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute left-6 sm:left-14 bottom-4 sm:bottom-6 w-44 sm:w-56 drop-shadow-[0_18px_24px_rgba(27,73,101,0.45)]"
                >
                  <svg viewBox="0 0 240 140" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Field traveler on motorcycle">
                    {/* Ground shadow */}
                    <ellipse cx="120" cy="126" rx="88" ry="8" fill="#102B3D" fillOpacity="0.45" />
                    {/* Rear & Front Wheels */}
                    <circle cx="58" cy="100" r="24" fill="#1B4965" stroke="#62B6CB" strokeWidth="5" />
                    <circle cx="58" cy="100" r="11" fill="#3A6F8F" />
                    <circle cx="182" cy="100" r="24" fill="#1B4965" stroke="#62B6CB" strokeWidth="5" />
                    <circle cx="182" cy="100" r="11" fill="#3A6F8F" />
                    {/* Swingarm & Frame */}
                    <path d="M58 100 L108 92 L145 64 L178 100" stroke="#5FA8D3" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M90 68 L142 62 L156 76 L112 92 Z" fill="#1B4965" />
                    {/* Fuel Tank */}
                    <path d="M110 60 C122 48, 146 50, 152 64 L112 72 Z" fill="#5FA8D3" />
                    {/* Seat */}
                    <path d="M74 64 C88 60, 102 64, 112 68 L82 74 Z" fill="#3A6F8F" />
                    {/* Headlight */}
                    <circle cx="164" cy="62" r="6" fill="#E6F4FA" />
                    <path d="M170 60 L215 48 L215 76 L170 65 Z" fill="#E6F4FA" fillOpacity="0.18" />
                    {/* Rider */}
                    <path d="M94 64 L106 38 L130 48 L120 68 Z" fill="#1B4965" />
                    {/* Backpack */}
                    <rect x="82" y="36" width="16" height="24" rx="6" fill="#3A6F8F" />
                    {/* Rider Arm & Leg */}
                    <path d="M114 42 L142 52" stroke="#62B6CB" strokeWidth="6" strokeLinecap="round" />
                    <path d="M104 66 L112 94" stroke="#3A6F8F" strokeWidth="7" strokeLinecap="round" />
                    {/* Helmet */}
                    <circle cx="118" cy="24" r="12" fill="#1B4965" stroke="#5FA8D3" strokeWidth="2" />
                    <path d="M120 20 H130 C131 24, 128 28, 122 28 Z" fill="#E6F4FA" fillOpacity="0.85" />
                  </svg>
                </motion.div>
              </div>

              {/* Floating Location Pin */}
              <motion.div
                initial={{ opacity: 0, scale: 0.5, y: -12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.55, type: "spring", stiffness: 220 }}
                className="absolute top-12 left-[48%] sm:left-[50%] z-20"
              >
                <FloatingElement duration={4} yOffset={6}>
                  <div className="h-11 w-11 rounded-full bg-[#FFFFFF] dark:bg-[#1B4965] border border-[#3A6F8F]/15 dark:border-[#5FA8D3]/30 shadow-[0_12px_24px_-6px_rgba(27,73,101,0.28)] flex items-center justify-center text-[#1B4965] dark:text-[#5FA8D3]">
                    <MapPin className="h-5 w-5 fill-[#5FA8D3]/35" />
                  </div>
                </FloatingElement>
              </motion.div>

              {/* Floating Travel Receipt Card */}
              <motion.div
                initial={{ opacity: 0, y: 20, rotate: 4 }}
                animate={{ opacity: 1, y: 0, rotate: 2 }}
                transition={{ duration: 0.65, delay: 0.4 }}
                className="relative sm:absolute sm:top-8 sm:right-8 z-20 mt-4 sm:mt-0 sm:w-56"
              >
                <FloatingElement duration={5.5} yOffset={8}>
                  <div className="rounded-[18px] bg-[#FFFFFF]/95 dark:bg-[#1A4460]/95 backdrop-blur-md border border-[#3A6F8F]/15 dark:border-[#5FA8D3]/25 p-4 shadow-[0_24px_48px_-14px_rgba(27,73,101,0.28)]">
                    <div className="flex items-center justify-between border-b border-[#3A6F8F]/10 dark:border-[#5FA8D3]/15 pb-2.5 mb-2.5">
                      <div className="flex items-center gap-2">
                        <Receipt className="h-4 w-4 text-[#62B6CB]" />
                        <span className="text-xs font-bold text-[#1B4965] dark:text-[#E6F4FA]">
                          Travel Receipt
                        </span>
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#E6F4FA] dark:bg-[#3A6F8F]/60 text-[#3A6F8F] dark:text-[#5FA8D3]">
                        OCR Ready
                      </span>
                    </div>

                    <div className="space-y-1.5 text-[11px] text-[#3A6F8F] dark:text-[#5FA8D3]">
                      <div className="flex justify-between">
                        <span>Fuel · HPCL Station</span>
                        <span className="font-semibold text-[#1B4965] dark:text-[#E6F4FA]">₹ 650</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Toll &amp; Route</span>
                        <span className="font-semibold text-[#1B4965] dark:text-[#E6F4FA]">₹ 250</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Daily Allowance</span>
                        <span className="font-semibold text-[#1B4965] dark:text-[#E6F4FA]">₹ 350</span>
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-dashed border-[#3A6F8F]/20 dark:border-[#5FA8D3]/25 flex items-center justify-between">
                      <span className="text-[11px] font-medium text-[#3A6F8F] dark:text-[#5FA8D3]">
                        Total Claim
                      </span>
                      <span className="text-base font-extrabold text-[#1B4965] dark:text-[#E6F4FA]">
                        ₹ 1,250
                      </span>
                    </div>

                    {/* Verification Checkmark Badge */}
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.85, type: "spring", stiffness: 260, damping: 16 }}
                      className="absolute -bottom-3 -right-3 h-10 w-10 rounded-full bg-[#1B4965] dark:bg-[#5FA8D3] border-2 border-[#FFFFFF] dark:border-[#1B4965] shadow-lg flex items-center justify-center text-[#E6F4FA] dark:text-[#1B4965]"
                    >
                      <Check className="h-5 w-5 stroke-[2.5]" />
                    </motion.div>
                  </div>
                </FloatingElement>
              </motion.div>

              {/* Floating Reimbursement Pill */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7, duration: 0.5 }}
                className="hidden sm:flex items-center gap-2.5 absolute bottom-5 right-8 z-20 rounded-[14px] bg-[#FFFFFF]/90 dark:bg-[#1B4965]/90 backdrop-blur-md border border-[#3A6F8F]/15 dark:border-[#5FA8D3]/25 px-3.5 py-2 shadow-lg"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-[#5FA8D3] animate-pulse" />
                <span className="text-[11px] font-semibold text-[#1B4965] dark:text-[#E6F4FA]">
                  Verified · Ready for HR Cycle
                </span>
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Demo Modal */}
      <AnimatePresence>
        {demoOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#1B4965]/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setDemoOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl rounded-[24px] bg-[#F3FAFD] dark:bg-[#1B4965] border border-[#3A6F8F]/20 dark:border-[#5FA8D3]/25 p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-[#1B4965] dark:text-[#E6F4FA]">
                    TripTally Interactive Walkthrough
                  </h3>
                  <p className="text-xs text-[#3A6F8F] dark:text-[#5FA8D3]">
                    See how a field claim moves from receipt upload to finance payout.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDemoOpen(false)}
                  aria-label="Close modal"
                  className="h-8 w-8 rounded-full bg-[#E6F4FA] dark:bg-[#3A6F8F]/40 flex items-center justify-center text-[#1B4965] dark:text-[#E6F4FA]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    icon: <ScanLine className="h-4 w-4" />,
                    step: "1. Local OCR",
                    text: "Upload image or PDF bills; TripTally extracts date, vendor, fuel litres & total.",
                  },
                  {
                    icon: <ShieldCheck className="h-4 w-4" />,
                    step: "2. Multi-Level Sign-off",
                    text: "L1 Verifier checks distance & receipts, then HR & Client Authoriser approve.",
                  },
                  {
                    icon: <Receipt className="h-4 w-4" />,
                    step: "3. Packs & Payout",
                    text: "Generate consolidated PDF & formula Excel packs and close finance payments.",
                  },
                ].map((d) => (
                  <div
                    key={d.step}
                    className="rounded-[16px] bg-[#FFFFFF] dark:bg-[#1D4D6B] border border-[#3A6F8F]/12 dark:border-[#5FA8D3]/20 p-4 space-y-2"
                  >
                    <div className="h-8 w-8 rounded-[8px] bg-[#E6F4FA] dark:bg-[#3A6F8F]/60 text-[#1B4965] dark:text-[#5FA8D3] flex items-center justify-center">
                      {d.icon}
                    </div>
                    <p className="text-xs font-bold text-[#1B4965] dark:text-[#E6F4FA]">{d.step}</p>
                    <p className="text-[11px] text-[#3A6F8F] dark:text-[#5FA8D3]/85 leading-relaxed">
                      {d.text}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setDemoOpen(false)}
                  className="rounded-[14px] px-4 py-2 text-xs font-semibold text-[#3A6F8F] dark:text-[#5FA8D3] hover:bg-[#E6F4FA] dark:hover:bg-[#3A6F8F]/30"
                >
                  Close
                </button>
                <Link
                  href="/login"
                  className="rounded-[14px] bg-[#1B4965] dark:bg-[#5FA8D3] px-5 py-2.5 text-xs font-semibold text-[#E6F4FA] dark:text-[#1B4965] inline-flex items-center gap-1.5"
                >
                  Try Live Portal <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
