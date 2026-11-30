"use client";

import React from "react";
import Link from "next/link";
import { TripTallyLogo } from "@/components/shared/TripTallyLogo";
import { Globe, Mail, Share2 } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-[#1B4965] text-[#E6F4FA] border-t border-[#5FA8D3]/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-[#5FA8D3]/15">
          {/* Brand Column */}
          <div className="md:col-span-4 space-y-4">
            <TripTallyLogo size={36} forceLightText />
            <p className="text-xs text-[#5FA8D3]/85 leading-relaxed max-w-xs">
              Travel. Claim. Track. Enterprise Travel &amp; Daily Allowance (TADA) automation with
              local OCR, multi-level verification, and audit-ready financial packs.
            </p>
          </div>

          {/* Links Columns */}
          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-6 text-xs">
            <div className="space-y-3">
              <h4 className="font-bold text-[#E6F4FA] uppercase tracking-wider text-[11px]">
                Product
              </h4>
              <ul className="space-y-2 text-[#5FA8D3]/85">
                <li>
                  <a href="#home" className="hover:text-[#E6F4FA] transition">
                    Home
                  </a>
                </li>
                <li>
                  <a href="#workflow" className="hover:text-[#E6F4FA] transition">
                    Workflow
                  </a>
                </li>
                <li>
                  <a href="#dashboard" className="hover:text-[#E6F4FA] transition">
                    Dashboard
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="font-bold text-[#E6F4FA] uppercase tracking-wider text-[11px]">
                Features
              </h4>
              <ul className="space-y-2 text-[#5FA8D3]/85">
                <li>
                  <a href="#capabilities" className="hover:text-[#E6F4FA] transition">
                    Local OCR
                  </a>
                </li>
                <li>
                  <a href="#portals" className="hover:text-[#E6F4FA] transition">
                    Role Portals
                  </a>
                </li>
                <li>
                  <a href="#analytics" className="hover:text-[#E6F4FA] transition">
                    Analytics
                  </a>
                </li>
                <li>
                  <a href="#capabilities" className="hover:text-[#E6F4FA] transition">
                    PDF &amp; Excel Packs
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="font-bold text-[#E6F4FA] uppercase tracking-wider text-[11px]">
                Resources
              </h4>
              <ul className="space-y-2 text-[#5FA8D3]/85">
                <li>
                  <Link href="/login" className="hover:text-[#E6F4FA] transition">
                    Launch Portal
                  </Link>
                </li>
                <li>
                  <a href="#about" className="hover:text-[#E6F4FA] transition">
                    Why TripTally
                  </a>
                </li>
                <li>
                  <a href="#testimonials" className="hover:text-[#E6F4FA] transition">
                    Customer Stories
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="font-bold text-[#E6F4FA] uppercase tracking-wider text-[11px]">
                Support &amp; Legal
              </h4>
              <ul className="space-y-2 text-[#5FA8D3]/85">
                <li>
                  <a href="#final-cta" className="hover:text-[#E6F4FA] transition">
                    Support
                  </a>
                </li>
                <li>
                  <a href="#final-cta" className="hover:text-[#E6F4FA] transition">
                    Contact
                  </a>
                </li>
                <li>
                  <a href="#about" className="hover:text-[#E6F4FA] transition">
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a href="#about" className="hover:text-[#E6F4FA] transition">
                    Terms of Service
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5FA8D3]/75">
          <p>© {new Date().getFullYear()} TripTally. All rights reserved.</p>
          <div className="flex items-center gap-3">
            <a
              href="#home"
              aria-label="Website"
              className="h-8 w-8 rounded-full border border-[#5FA8D3]/20 flex items-center justify-center hover:bg-[#3A6F8F]/50 transition"
            >
              <Globe className="h-3.5 w-3.5" />
            </a>
            <a
              href="#final-cta"
              aria-label="Contact"
              className="h-8 w-8 rounded-full border border-[#5FA8D3]/20 flex items-center justify-center hover:bg-[#3A6F8F]/50 transition"
            >
              <Mail className="h-3.5 w-3.5" />
            </a>
            <a
              href="#portals"
              aria-label="Share"
              className="h-8 w-8 rounded-full border border-[#5FA8D3]/20 flex items-center justify-center hover:bg-[#3A6F8F]/50 transition"
            >
              <Share2 className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
