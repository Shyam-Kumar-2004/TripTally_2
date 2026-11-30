"use client";

import React from "react";
import { motion } from "framer-motion";
import { Check, ArrowRight, MapPin, ShieldCheck, IndianRupee, Receipt } from "lucide-react";
import { ScrollReveal, FloatingElement } from "./animations";

const BENEFITS = [
  "Reduce manual work and paperwork across field teams.",
  "Ensure reimbursement policy compliance automatically.",
  "Gain complete claim visibility from upload to payout.",
  "Improve approval productivity with structured L1/HR/Client queues.",
  "Maintain an organised, audit-ready expense archive.",
];

export function BenefitsSection() {
  return (
    <section id="about" className="py-16 lg:py-24 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-[28px] bg-[#F3FAFD] dark:bg-[#183E57]/80 border border-[#3A6F8F]/12 dark:border-[#5FA8D3]/18 p-6 sm:p-10 lg:p-14 shadow-[0_24px_60px_-20px_rgba(27,73,101,0.12)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy & Checkmarks */}
            <ScrollReveal className="lg:col-span-6 space-y-6">
              <span className="text-xs font-bold uppercase tracking-widest text-[#62B6CB] dark:text-[#5FA8D3]">
                Why TripTally?
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1B4965] dark:text-[#E6F4FA] leading-tight">
                Smarter Travel Management for Your Team
              </h2>

              <ul className="space-y-3.5 pt-1">
                {BENEFITS.map((item, idx) => (
                  <motion.li
                    key={item}
                    initial={{ opacity: 0, x: -12 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.4, delay: idx * 0.08 }}
                    className="flex items-start gap-3"
                  >
                    <span className="mt-0.5 h-5 w-5 rounded-full bg-[#1B4965] dark:bg-[#5FA8D3] text-[#E6F4FA] dark:text-[#1B4965] flex items-center justify-center shrink-0">
                      <Check className="h-3 w-3 stroke-[2.8]" />
                    </span>
                    <span className="text-sm sm:text-[15px] text-[#3A6F8F] dark:text-[#E6F4FA]/85 font-medium">
                      {item}
                    </span>
                  </motion.li>
                ))}
              </ul>

              <div className="pt-2">
                <a
                  href="#capabilities"
                  className="inline-flex items-center gap-2 rounded-[14px] border border-[#3A6F8F]/20 dark:border-[#5FA8D3]/30 bg-[#FFFFFF] dark:bg-[#1B4965] hover:bg-[#E6F4FA] dark:hover:bg-[#3A6F8F]/40 px-5 py-3 text-xs font-bold text-[#1B4965] dark:text-[#E6F4FA] shadow-sm transition-all hover:-translate-y-0.5"
                >
                  Explore Capabilities <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </ScrollReveal>

            {/* Right Floating Travel Reimbursement Illustration */}
            <div className="lg:col-span-6 relative min-h-[320px] flex items-center justify-center">
              {/* Soft Dusty Rose Radial Backdrop */}
              <div className="absolute w-72 h-72 rounded-full bg-gradient-to-tr from-[#5FA8D3]/45 to-[#62B6CB]/25 dark:from-[#5FA8D3]/15 dark:to-[#3A6F8F]/30 blur-2xl" />

              <div className="relative w-full max-w-md h-80 flex items-center justify-center">
                {/* Main Floating Receipt Card */}
                <FloatingElement duration={5} yOffset={8} className="relative z-10">
                  <div className="w-64 sm:w-72 rounded-[20px] bg-[#FFFFFF] dark:bg-[#1B4965] border border-[#3A6F8F]/15 dark:border-[#5FA8D3]/25 p-5 shadow-[0_28px_56px_-16px_rgba(27,73,101,0.22)] -rotate-2">
                    <div className="flex items-center justify-between pb-3 border-b border-[#3A6F8F]/10 dark:border-[#5FA8D3]/15">
                      <div className="flex items-center gap-2">
                        <Receipt className="h-4 w-4 text-[#62B6CB]" />
                        <span className="text-xs font-bold text-[#1B4965] dark:text-[#E6F4FA]">
                          Reimbursement Slip
                        </span>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E6F4FA] dark:bg-[#3A6F8F]/60 text-[#1B4965] dark:text-[#5FA8D3]">
                        Approved
                      </span>
                    </div>

                    <div className="py-4 flex items-center justify-center">
                      <div className="h-16 w-16 rounded-2xl bg-[#E6F4FA] dark:bg-[#1F5170] border border-[#5FA8D3]/40 flex items-center justify-center text-[#1B4965] dark:text-[#5FA8D3]">
                        <IndianRupee className="h-8 w-8 stroke-[2.2]" />
                      </div>
                    </div>

                    <div className="space-y-1.5 text-[11px] text-[#3A6F8F] dark:text-[#5FA8D3]">
                      <div className="flex justify-between">
                        <span>Travel &amp; Fuel</span>
                        <span className="font-semibold text-[#1B4965] dark:text-[#E6F4FA]">₹ 3,420</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Daily Allowance</span>
                        <span className="font-semibold text-[#1B4965] dark:text-[#E6F4FA]">₹ 1,400</span>
                      </div>
                    </div>
                  </div>
                </FloatingElement>

                {/* Floating Location Chip (Top Left) */}
                <FloatingElement duration={4.2} yOffset={6} delay={0.5} className="absolute top-3 left-2 sm:left-4 z-20">
                  <div className="rounded-[14px] bg-[#FFFFFF]/95 dark:bg-[#1F5170] border border-[#3A6F8F]/15 dark:border-[#5FA8D3]/25 px-3.5 py-2.5 shadow-lg flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#62B6CB]" />
                    <span className="text-xs font-semibold text-[#1B4965] dark:text-[#E6F4FA]">
                      Route Verified
                    </span>
                  </div>
                </FloatingElement>

                {/* Floating Approval Badge (Bottom Right) */}
                <FloatingElement duration={4.8} yOffset={7} delay={0.8} className="absolute bottom-4 right-2 sm:right-4 z-20">
                  <div className="rounded-[14px] bg-[#1B4965] dark:bg-[#5FA8D3] text-[#E6F4FA] dark:text-[#1B4965] px-4 py-2.5 shadow-xl flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4" />
                    <span className="text-xs font-bold">Audit Trail Logged</span>
                  </div>
                </FloatingElement>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
