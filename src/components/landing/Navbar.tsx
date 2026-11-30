"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  ChevronDown,
  Menu,
  X,
  ScanLine,
  GitBranch,
  FileSpreadsheet,
  ShieldCheck,
  BarChart3,
  Users,
  BookOpen,
  HelpCircle,
} from "lucide-react";
import { TripTallyLogo } from "@/components/shared/TripTallyLogo";
import { ThemeToggle } from "@/components/shared/ThemeProvider";

const FEATURES_MENU = [
  {
    title: "Local OCR & Bill Reading",
    desc: "Extract date, amount, fuel & vendor locally",
    href: "#capabilities",
    icon: <ScanLine className="h-4 w-4" />,
  },
  {
    title: "Multi-Level Approvals",
    desc: "Verifier → HR → Client Authoriser stages",
    href: "#workflow",
    icon: <GitBranch className="h-4 w-4" />,
  },
  {
    title: "PDF & Excel Packs",
    desc: "Consolidated reports & formula workbooks",
    href: "#capabilities",
    icon: <FileSpreadsheet className="h-4 w-4" />,
  },
  {
    title: "Security & Audit Control",
    desc: "Role permissions, duplicate checks & logs",
    href: "#capabilities",
    icon: <ShieldCheck className="h-4 w-4" />,
  },
];

const RESOURCES_MENU = [
  {
    title: "Interactive Dashboard",
    desc: "Explore live claim & approval workspace",
    href: "#dashboard",
    icon: <BarChart3 className="h-4 w-4" />,
  },
  {
    title: "Role-Based Portals",
    desc: "6 connected portals across your org",
    href: "#portals",
    icon: <Users className="h-4 w-4" />,
  },
  {
    title: "Analytics & Insights",
    desc: "Filterable spend & turnaround metrics",
    href: "#analytics",
    icon: <BookOpen className="h-4 w-4" />,
  },
  {
    title: "Customer Stories",
    desc: "See how teams simplify TADA claims",
    href: "#testimonials",
    icon: <HelpCircle className="h-4 w-4" />,
  },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [activeNav, setActiveNav] = useState("home");
  const [openDropdown, setOpenDropdown] = useState<"features" | "resources" | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      const sections = ["home", "workflow", "capabilities", "analytics", "about"];
      for (const id of [...sections].reverse()) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 140) {
          setActiveNav(id);
          break;
        }
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navLinkClass = (id: string) =>
    `relative px-1 py-1.5 text-sm font-medium transition-colors duration-200 ${
      activeNav === id
        ? "text-[#1B4965] dark:text-[#E6F4FA]"
        : "text-[#3A6F8F] hover:text-[#1B4965] dark:text-[#5FA8D3]/85 dark:hover:text-[#E6F4FA]"
    }`;

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? "h-16 bg-[#F3FAFD]/85 dark:bg-[#1B4965]/88 backdrop-blur-xl border-b border-[#3A6F8F]/12 dark:border-[#5FA8D3]/15 shadow-[0_6px_28px_-10px_rgba(27,73,101,0.14)]"
          : "h-20 bg-transparent border-b border-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-4">
        {/* Left: Logo + Brand */}
        <Link href="#home" className="shrink-0">
          <TripTallyLogo size={36} />
        </Link>

        {/* Center Navigation */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary Navigation">
          <a href="#home" className={navLinkClass("home")}>
            Home
            {activeNav === "home" && (
              <motion.span
                layoutId="nav-underline"
                className="absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full bg-[#1B4965] dark:bg-[#5FA8D3]"
              />
            )}
          </a>

          {/* Features Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenDropdown("features")}
            onMouseLeave={() => setOpenDropdown(null)}
          >
            <button
              type="button"
              onClick={() => setOpenDropdown(openDropdown === "features" ? null : "features")}
              className={`${navLinkClass("capabilities")} inline-flex items-center gap-1`}
              aria-expanded={openDropdown === "features"}
            >
              Features
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  openDropdown === "features" ? "rotate-180" : ""
                }`}
              />
            </button>
            <AnimatePresence>
              {openDropdown === "features" && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98 }}
                  transition={{ duration: 0.18 }}
                  className="absolute left-0 top-full pt-3 w-72"
                >
                  <div className="rounded-[18px] bg-[#FFFFFF] dark:bg-[#183E57] border border-[#3A6F8F]/15 dark:border-[#5FA8D3]/20 shadow-[0_20px_48px_-14px_rgba(27,73,101,0.22)] p-2.5 space-y-1">
                    {FEATURES_MENU.map((item) => (
                      <a
                        key={item.title}
                        href={item.href}
                        onClick={() => setOpenDropdown(null)}
                        className="flex items-start gap-3 rounded-[12px] p-2.5 hover:bg-[#E6F4FA] dark:hover:bg-[#3A6F8F]/40 transition"
                      >
                        <div className="h-8 w-8 rounded-[8px] bg-[#E6F4FA] dark:bg-[#1B4965] text-[#1B4965] dark:text-[#5FA8D3] flex items-center justify-center shrink-0 mt-0.5">
                          {item.icon}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[#1B4965] dark:text-[#E6F4FA]">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-[#3A6F8F] dark:text-[#5FA8D3]/80">
                            {item.desc}
                          </p>
                        </div>
                      </a>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <a href="#workflow" className={navLinkClass("workflow")}>
            Workflow
            {activeNav === "workflow" && (
              <motion.span
                layoutId="nav-underline"
                className="absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full bg-[#1B4965] dark:bg-[#5FA8D3]"
              />
            )}
          </a>

          {/* Resources Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenDropdown("resources")}
            onMouseLeave={() => setOpenDropdown(null)}
          >
            <button
              type="button"
              onClick={() => setOpenDropdown(openDropdown === "resources" ? null : "resources")}
              className={`${navLinkClass("analytics")} inline-flex items-center gap-1`}
              aria-expanded={openDropdown === "resources"}
            >
              Resources
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  openDropdown === "resources" ? "rotate-180" : ""
                }`}
              />
            </button>
            <AnimatePresence>
              {openDropdown === "resources" && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98 }}
                  transition={{ duration: 0.18 }}
                  className="absolute left-0 top-full pt-3 w-72"
                >
                  <div className="rounded-[18px] bg-[#FFFFFF] dark:bg-[#183E57] border border-[#3A6F8F]/15 dark:border-[#5FA8D3]/20 shadow-[0_20px_48px_-14px_rgba(27,73,101,0.22)] p-2.5 space-y-1">
                    {RESOURCES_MENU.map((item) => (
                      <a
                        key={item.title}
                        href={item.href}
                        onClick={() => setOpenDropdown(null)}
                        className="flex items-start gap-3 rounded-[12px] p-2.5 hover:bg-[#E6F4FA] dark:hover:bg-[#3A6F8F]/40 transition"
                      >
                        <div className="h-8 w-8 rounded-[8px] bg-[#E6F4FA] dark:bg-[#1B4965] text-[#1B4965] dark:text-[#5FA8D3] flex items-center justify-center shrink-0 mt-0.5">
                          {item.icon}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[#1B4965] dark:text-[#E6F4FA]">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-[#3A6F8F] dark:text-[#5FA8D3]/80">
                            {item.desc}
                          </p>
                        </div>
                      </a>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <a href="#about" className={navLinkClass("about")}>
            About
          </a>
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5">
          <ThemeToggle compact className="hidden sm:inline-flex" />
          <Link
            href="/login"
            className="hidden sm:inline-flex rounded-[14px] border border-[#3A6F8F]/20 dark:border-[#5FA8D3]/25 bg-[#FFFFFF]/80 dark:bg-[#3A6F8F]/30 hover:bg-[#FFFFFF] dark:hover:bg-[#3A6F8F]/50 px-4 py-2 text-xs font-semibold text-[#1B4965] dark:text-[#E6F4FA] transition"
          >
            Sign In
          </Link>
          <Link
            href="/login"
            className="hidden sm:inline-flex rounded-[14px] bg-[#1B4965] dark:bg-[#5FA8D3] hover:bg-[#235A7B] dark:hover:bg-[#BEE9E8] px-4 py-2 text-xs font-semibold text-[#E6F4FA] dark:text-[#1B4965] items-center gap-1.5 shadow-[0_8px_20px_-6px_rgba(27,73,101,0.45)] transition-all duration-200 hover:-translate-y-0.5"
          >
            Launch Portal <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          {/* Mobile Menu Button */}
          <div className="flex lg:hidden items-center gap-2">
            <ThemeToggle compact />
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle Menu"
              className="h-9 w-9 rounded-[10px] border border-[#3A6F8F]/15 dark:border-[#5FA8D3]/20 bg-[#FFFFFF]/80 dark:bg-[#3A6F8F]/30 flex items-center justify-center text-[#1B4965] dark:text-[#E6F4FA]"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="lg:hidden overflow-hidden bg-[#F3FAFD]/95 dark:bg-[#1B4965]/95 backdrop-blur-xl border-b border-[#3A6F8F]/15 dark:border-[#5FA8D3]/15"
          >
            <div className="px-4 py-4 space-y-2">
              {[
                { label: "Home", href: "#home" },
                { label: "Features", href: "#capabilities" },
                { label: "Workflow", href: "#workflow" },
                { label: "Dashboard", href: "#dashboard" },
                { label: "Portals", href: "#portals" },
                { label: "About", href: "#about" },
              ].map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-[10px] px-3 py-2.5 text-sm font-medium text-[#1B4965] dark:text-[#E6F4FA] hover:bg-[#E6F4FA] dark:hover:bg-[#3A6F8F]/40 transition"
                >
                  {item.label}
                </a>
              ))}
              <div className="pt-2 flex flex-col gap-2 border-t border-[#3A6F8F]/12 dark:border-[#5FA8D3]/15">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center rounded-[14px] border border-[#3A6F8F]/20 dark:border-[#5FA8D3]/25 py-2.5 text-sm font-semibold text-[#1B4965] dark:text-[#E6F4FA]"
                >
                  Sign In
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center rounded-[14px] bg-[#1B4965] dark:bg-[#5FA8D3] py-2.5 text-sm font-semibold text-[#E6F4FA] dark:text-[#1B4965]"
                >
                  Launch Portal
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
