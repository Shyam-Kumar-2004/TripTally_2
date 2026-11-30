"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, CalendarCheck, Receipt, MapPin, X, CheckCircle2 } from "lucide-react";
import { FloatingElement } from "./animations";
import { toast } from "sonner";

export function FinalCTA() {
  const [bookOpen, setBookOpen] = useState(false);
  const [orgName, setOrgName] = useState("");
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleBookSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    toast.success("Demo request noted. You can also explore the live portal right away.");
  };

  return (
    <section id="final-cta" className="py-16 lg:py-24 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-[28px] overflow-hidden bg-[#1B4965] text-[#E6F4FA] px-6 py-14 sm:px-12 sm:py-20 shadow-[0_32px_80px_-20px_rgba(27,73,101,0.45)]">
          {/* Muted Mauve & Dusty Rose Gradient Accents */}
          <div className="pointer-events-none absolute -top-28 -left-20 w-80 h-80 rounded-full bg-[#62B6CB]/25 blur-[90px]" />
          <div className="pointer-events-none absolute -bottom-28 -right-16 w-96 h-96 rounded-full bg-[#5FA8D3]/25 blur-[100px]" />

          {/* Floating Decorative Elements */}
          <FloatingElement duration={6} yOffset={8} className="hidden md:block absolute top-10 left-12 opacity-25">
            <div className="rounded-[14px] border border-[#5FA8D3]/40 bg-[#3A6F8F]/40 p-3">
              <Receipt className="h-6 w-6 text-[#5FA8D3]" />
            </div>
          </FloatingElement>
          <FloatingElement duration={5.2} yOffset={10} delay={0.7} className="hidden md:block absolute bottom-10 right-14 opacity-25">
            <div className="rounded-[14px] border border-[#5FA8D3]/40 bg-[#3A6F8F]/40 p-3">
              <MapPin className="h-6 w-6 text-[#5FA8D3]" />
            </div>
          </FloatingElement>

          <div className="relative z-10 max-w-2xl mx-auto text-center space-y-6">
            <span className="inline-block rounded-full border border-[#5FA8D3]/35 bg-[#3A6F8F]/40 px-3.5 py-1 text-xs font-semibold text-[#5FA8D3]">
              Start Simplifying Travel Claims
            </span>

            <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-[#E6F4FA]">
              Ready to Simplify Your Travel Claims?
            </h2>

            <p className="text-sm sm:text-base text-[#E6F4FA]/80 max-w-lg mx-auto leading-relaxed">
              Bring your employees, approvals and reimbursements together with TripTally.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
              <Link
                href="/login"
                className="rounded-[14px] bg-[#5FA8D3] hover:bg-[#BEE9E8] px-7 py-3.5 text-sm font-bold text-[#1B4965] inline-flex items-center gap-2 shadow-lg hover:-translate-y-0.5 transition"
              >
                Launch TripTally <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setBookOpen(true);
                }}
                className="rounded-[14px] border border-[#5FA8D3]/35 bg-[#3A6F8F]/35 hover:bg-[#3A6F8F]/60 px-6 py-3.5 text-sm font-semibold text-[#E6F4FA] inline-flex items-center gap-2 transition"
              >
                <CalendarCheck className="h-4 w-4 text-[#5FA8D3]" />
                Book a Demo
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Book Demo Modal */}
      <AnimatePresence>
        {bookOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setBookOpen(false)}
            className="fixed inset-0 z-50 bg-[#1B4965]/70 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[22px] bg-[#F3FAFD] dark:bg-[#1B4965] border border-[#3A6F8F]/20 dark:border-[#5FA8D3]/25 p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-[#1B4965] dark:text-[#E6F4FA]">
                  Request a TripTally Walkthrough
                </h3>
                <button
                  type="button"
                  onClick={() => setBookOpen(false)}
                  className="h-8 w-8 rounded-full bg-[#E6F4FA] dark:bg-[#3A6F8F]/50 flex items-center justify-center text-[#1B4965] dark:text-[#E6F4FA]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {submitted ? (
                <div className="py-6 text-center space-y-3">
                  <CheckCircle2 className="h-10 w-10 text-[#1B4965] dark:text-[#5FA8D3] mx-auto" />
                  <p className="text-sm font-bold text-[#1B4965] dark:text-[#E6F4FA]">
                    Request Recorded
                  </p>
                  <p className="text-xs text-[#3A6F8F] dark:text-[#5FA8D3]">
                    In the meantime, you can sign in directly to explore all 6 TripTally portals.
                  </p>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 rounded-[14px] bg-[#1B4965] dark:bg-[#5FA8D3] px-5 py-2.5 text-xs font-bold text-[#E6F4FA] dark:text-[#1B4965]"
                  >
                    Open Login Portal <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleBookSubmit} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#1B4965] dark:text-[#E6F4FA] mb-1">
                      Organization Name
                    </label>
                    <input
                      type="text"
                      required
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      placeholder="Your company name"
                      className="cosmic-input w-full rounded-[12px] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1B4965] dark:text-[#E6F4FA] mb-1">
                      Work Email
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      className="cosmic-input w-full rounded-[12px] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-[14px] bg-[#1B4965] dark:bg-[#5FA8D3] py-3 text-xs font-bold text-[#E6F4FA] dark:text-[#1B4965]"
                  >
                    Submit Demo Request
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
