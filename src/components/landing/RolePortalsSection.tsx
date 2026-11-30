"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  User,
  ClipboardCheck,
  UserCheck,
  Briefcase,
  Landmark,
  Settings2,
  ArrowRight,
  Check,
} from "lucide-react";
import { ScrollReveal } from "./animations";

const ROLES = [
  {
    title: "Employee Portal",
    badge: "Submitter",
    icon: User,
    points: ["Submit travel claims", "Upload receipts & bills", "Track reimbursements live"],
  },
  {
    title: "Verifier — Level 1",
    badge: "L1 Review",
    icon: ClipboardCheck,
    points: [
      "Verify uploaded receipts",
      "Inspect fuel & distance details",
      "Approve or return claims",
    ],
  },
  {
    title: "Client Authoriser — Level 2",
    badge: "Client Sign-off",
    icon: UserCheck,
    points: [
      "Review verified claims",
      "Approve reimbursement batches",
      "Access full claim evidence",
    ],
  },
  {
    title: "HR TADA Coordinator",
    badge: "HR Operations",
    icon: Briefcase,
    points: [
      "Manage 10th/25th claim cycles",
      "Handle exceptions & duplicates",
      "Generate PDF & Excel reports",
    ],
  },
  {
    title: "Finance Team",
    badge: "Payouts",
    icon: Landmark,
    points: [
      "Manage client invoices",
      "Record partial & full payments",
      "Track outstanding amounts",
    ],
  },
  {
    title: "Administrator",
    badge: "Governance",
    icon: Settings2,
    points: [
      "Manage users & role access",
      "Configure allowance policies",
      "Manage system settings & logs",
    ],
  },
];

export function RolePortalsSection() {
  return (
    <section id="portals" className="py-16 lg:py-24 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-xl space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#62B6CB] dark:text-[#5FA8D3]">
              Role-Based Portals
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1B4965] dark:text-[#E6F4FA]">
              One Platform. Every Role Connected.
            </h2>
            <p className="text-sm sm:text-base text-[#3A6F8F] dark:text-[#5FA8D3]/90">
              Dedicated, permission-scoped workspaces for every stakeholder in your travel
              reimbursement lifecycle.
            </p>
          </div>
          <Link
            href="/login"
            className="self-start md:self-auto rounded-[14px] bg-[#1B4965] dark:bg-[#5FA8D3] px-5 py-3 text-xs font-semibold text-[#E6F4FA] dark:text-[#1B4965] inline-flex items-center gap-2 shadow-sm hover:-translate-y-0.5 transition"
          >
            Explore All Portals <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </ScrollReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {ROLES.map((role, idx) => {
            const Icon = role.icon;
            return (
              <motion.div
                key={role.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
                whileHover={{ y: -4 }}
                className="rounded-[18px] bg-[#FFFFFF] dark:bg-[#183E57] border border-[#3A6F8F]/12 dark:border-[#5FA8D3]/18 p-6 shadow-[0_10px_30px_-14px_rgba(27,73,101,0.1)] hover:shadow-[0_20px_46px_-14px_rgba(27,73,101,0.18)] transition-all duration-250 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="h-11 w-11 rounded-[12px] bg-[#E6F4FA] dark:bg-[#1B4965] border border-[#3A6F8F]/12 dark:border-[#5FA8D3]/20 flex items-center justify-center text-[#1B4965] dark:text-[#5FA8D3]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-[#F3FAFD] dark:bg-[#3A6F8F]/55 border border-[#3A6F8F]/12 dark:border-[#5FA8D3]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#3A6F8F] dark:text-[#5FA8D3]">
                      {role.badge}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-[#1B4965] dark:text-[#E6F4FA]">
                    {role.title}
                  </h3>

                  <ul className="mt-3.5 space-y-2">
                    {role.points.map((pt) => (
                      <li
                        key={pt}
                        className="flex items-center gap-2 text-xs text-[#3A6F8F] dark:text-[#5FA8D3]/90"
                      >
                        <Check className="h-3.5 w-3.5 text-[#62B6CB] dark:text-[#5FA8D3] shrink-0" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
