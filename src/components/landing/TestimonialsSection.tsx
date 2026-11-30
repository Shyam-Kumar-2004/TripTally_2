"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";
import { ScrollReveal } from "./animations";

const SAMPLE_TESTIMONIALS = [
  {
    quote:
      "Sample Quote: TripTally simplified our travel reimbursement workflow — moving from scattered spreadsheets to a structured L1, HR, and Client Authoriser pipeline.",
    name: "Customer Name Placeholder",
    designation: "HR Operations Lead",
    company: "Sample Organization A",
    initials: "HR",
  },
  {
    quote:
      "Sample Quote: Local OCR receipt reading and automatic fuel-rate verification save our verifiers hours during every 10th and 25th claim cycle.",
    name: "Verifier Name Placeholder",
    designation: "Regional Verifier",
    company: "Sample Organization B",
    initials: "VR",
  },
  {
    quote:
      "Sample Quote: Having formula-driven Excel workbooks and merged PDF receipt packs generated straight from frozen batches makes finance reconciliation effortless.",
    name: "Finance Lead Placeholder",
    designation: "Finance Controller",
    company: "Sample Organization C",
    initials: "FN",
  },
];

export function TestimonialsSection() {
  const [index, setIndex] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const prev = () => setIndex((i) => (i - 1 + SAMPLE_TESTIMONIALS.length) % SAMPLE_TESTIMONIALS.length);
  const next = () => setIndex((i) => (i + 1) % SAMPLE_TESTIMONIALS.length);

  const current = SAMPLE_TESTIMONIALS[index];

  return (
    <section id="testimonials" className="py-12 lg:py-20 relative">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div
            onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touchStartX === null) return;
              const diff = e.changedTouches[0].clientX - touchStartX;
              if (diff > 40) prev();
              if (diff < -40) next();
              setTouchStartX(null);
            }}
            className="rounded-[24px] bg-[#F3FAFD] dark:bg-[#183E57] border border-[#3A6F8F]/14 dark:border-[#5FA8D3]/20 p-6 sm:p-10 shadow-[0_18px_46px_-18px_rgba(27,73,101,0.12)]"
          >
            <div className="flex items-center justify-between gap-4 mb-4">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#62B6CB] dark:text-[#5FA8D3]">
                Sample Layout · Placeholder Preview
              </span>
              <div className="flex items-center gap-2">
                {SAMPLE_TESTIMONIALS.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`View testimonial ${idx + 1}`}
                    onClick={() => setIndex(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === index
                        ? "w-6 bg-[#1B4965] dark:bg-[#5FA8D3]"
                        : "w-2 bg-[#3A6F8F]/25 dark:bg-[#5FA8D3]/30"
                    }`}
                  />
                ))}
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={index}
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.25 }}
                className="flex flex-col md:flex-row md:items-center justify-between gap-6"
              >
                <div className="flex items-start gap-4 flex-1">
                  <Quote className="h-8 w-8 text-[#5FA8D3] shrink-0 mt-0.5" />
                  <p className="text-sm sm:text-base font-medium text-[#1B4965] dark:text-[#E6F4FA] leading-relaxed">
                    {current.quote}
                  </p>
                </div>

                <div className="flex items-center justify-between md:justify-end gap-4 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-[#3A6F8F]/10">
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 rounded-full bg-[#1B4965] dark:bg-[#5FA8D3] text-[#E6F4FA] dark:text-[#1B4965] flex items-center justify-center text-xs font-bold">
                      {current.initials}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#1B4965] dark:text-[#E6F4FA]">
                        {current.name}
                      </p>
                      <p className="text-[11px] text-[#3A6F8F] dark:text-[#5FA8D3]">
                        {current.designation} · {current.company}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={prev}
                      aria-label="Previous testimonial"
                      className="h-9 w-9 rounded-full border border-[#3A6F8F]/15 dark:border-[#5FA8D3]/25 bg-[#FFFFFF] dark:bg-[#1B4965] flex items-center justify-center text-[#1B4965] dark:text-[#E6F4FA] hover:bg-[#E6F4FA] dark:hover:bg-[#3A6F8F]/50 transition"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={next}
                      aria-label="Next testimonial"
                      className="h-9 w-9 rounded-full border border-[#3A6F8F]/15 dark:border-[#5FA8D3]/25 bg-[#FFFFFF] dark:bg-[#1B4965] flex items-center justify-center text-[#1B4965] dark:text-[#E6F4FA] hover:bg-[#E6F4FA] dark:hover:bg-[#3A6F8F]/50 transition"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
