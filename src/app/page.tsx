import Link from "next/link";
import {
  ArrowRight,
  Zap,
  ShieldCheck,
  FileSpreadsheet,
  Sparkles,
  ScanLine,
  Layers,
  Receipt,
  CheckCircle2,
  Lock,
  Smartphone,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#050611] text-slate-100 relative overflow-x-hidden">
      {/* Cosmic Background Glow Beams (inspired by Resq.io visual theme) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[1000px] h-[520px] rounded-full bg-violet-600/20 blur-[140px]" />
        <div className="absolute top-24 -right-32 w-[560px] h-[560px] rounded-full bg-cyan-500/15 blur-[130px]" />
        <div className="absolute bottom-0 left-1/4 w-[620px] h-[360px] rounded-full bg-indigo-600/15 blur-[130px]" />
      </div>

      {/* Navbar */}
      <header className="relative z-10 border-b border-violet-500/15 bg-[#050611]/75 backdrop-blur-xl sticky top-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl overflow-hidden border border-violet-400/40 shadow-glow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.jpg" alt="TripTally Logo" className="h-full w-full object-cover" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight text-white">Trip</span>
              <span className="font-bold text-lg tracking-tight text-gradient-brand">Tally</span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm text-slate-300">
            <a href="#workflow" className="hover:text-white transition">
              9-Step Pipeline
            </a>
            <a href="#capabilities" className="hover:text-white transition">
              Capabilities
            </a>
            <a href="#roles" className="hover:text-white transition">
              Role Portals
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-full border border-violet-400/30 bg-white/5 hover:bg-white/10 px-4 py-2 text-sm font-medium text-white transition"
            >
              Sign In
            </Link>
            <Link
              href="/login"
              className="cosmic-btn rounded-full px-5 py-2 text-sm font-semibold text-white inline-flex items-center gap-1.5"
            >
              Launch Portal <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section (Resq.io split layout + floating dashboard preview) */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-20 lg:pt-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-3.5 py-1.5 text-xs font-medium text-violet-200">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              100% Local OCR · Zero External AI Exposure
            </div>

            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.08] text-white">
              Claim fast when{" "}
              <span className="text-gradient-brand">field travel</span> moves
            </h1>

            <p className="text-base text-slate-300 leading-relaxed">
              A unified Travel &amp; Daily Allowance (TADA) platform to capture bills,
              verify fuel &amp; distance, enforce multi-level approvals, generate consolidated
              PDF/Excel packs, and track client invoicing — faster, together.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                href="/login"
                className="cosmic-btn rounded-full px-6 py-3 text-sm font-semibold text-white inline-flex items-center gap-2"
              >
                Open TripTally <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#roles"
                className="rounded-full border border-white/15 bg-white/5 hover:bg-white/10 px-6 py-3 text-sm font-medium text-slate-200 transition"
              >
                View 6 Role Portals
              </a>
            </div>

            <div className="pt-3 flex items-center gap-6 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Claim · Track · Approve
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Smartphone className="h-4 w-4 text-cyan-400" /> Installable PWA
              </span>
            </div>
          </div>

          {/* Floating Glass Dashboard Showcase Card (Resq.io Hero Visual) */}
          <div className="lg:col-span-7">
            <div className="cosmic-card rounded-3xl p-4 sm:p-5 border border-violet-400/30 shadow-[0_24px_80px_-20px_rgba(124,58,237,0.4)]">
              {/* Top Window Strip */}
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/logo.jpg"
                    alt="TripTally"
                    className="h-8 w-8 rounded-lg object-cover border border-violet-400/40"
                  />
                  <div>
                    <p className="text-sm font-semibold text-white">Welcome to TripTally</p>
                    <p className="text-[11px] text-slate-400">
                      Real-time TADA Claim, OCR &amp; Approval Telemetry
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3 py-1 text-[11px] font-medium text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  All Systems Operational
                </span>
              </div>

              {/* Preview KPI Trio */}
              <div className="grid grid-cols-3 gap-3 mt-4">
                <div className="rounded-2xl bg-[#0a0d22] border border-violet-500/20 p-3.5">
                  <div className="flex items-center gap-2">
                    <span className="h-7 w-7 rounded-full bg-violet-500/20 text-violet-300 flex items-center justify-center">
                      <Zap className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-xl font-bold text-white">9-Step</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5">Strict Approval Flow</p>
                </div>

                <div className="rounded-2xl bg-[#0a0d22] border border-emerald-500/20 p-3.5">
                  <div className="flex items-center gap-2">
                    <span className="h-7 w-7 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-xl font-bold text-white">100%</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5">Claims Saved Archive</p>
                </div>

                <div className="rounded-2xl bg-[#0a0d22] border border-cyan-500/20 p-3.5">
                  <div className="flex items-center gap-2">
                    <span className="h-7 w-7 rounded-full bg-cyan-500/20 text-cyan-300 flex items-center justify-center">
                      <ScanLine className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-xl font-bold text-white">9 Flags</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5">Auto Smart Checks</p>
                </div>
              </div>

              {/* Hero Logo Banner + Live Workflow Status */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 mt-4">
                <div className="sm:col-span-7 rounded-2xl overflow-hidden border border-violet-400/25 bg-[#060816] relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/logo.jpg"
                    alt="TripTally — Claim, Track, Approve"
                    className="w-full h-44 object-cover"
                  />
                </div>
                <div className="sm:col-span-5 rounded-2xl border border-violet-400/25 bg-gradient-to-br from-violet-600/20 via-[#0d1029] to-cyan-500/10 p-4 flex flex-col justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-violet-200">
                    <Sparkles className="h-4 w-4 text-cyan-300" />
                    Smart OCR Engine
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed my-2">
                    Extracts bill date, vendor, fuel litres, rate/L, total &amp; vehicle number
                    locally with human confirmation.
                  </p>
                  <Link
                    href="/login"
                    className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1"
                  >
                    Try with demo login <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Unified TADA Platform Pipeline Section (Resq.io middle block) */}
      <section id="workflow" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="cosmic-card rounded-3xl p-6 sm:p-10 border border-violet-500/25">
          <div className="max-w-2xl mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Unified TADA <span className="text-gradient-brand">automation platform</span>
            </h2>
            <p className="text-sm text-slate-400 mt-2">
              Every claim moves through an auditable, tamper-proof sequence. No stage can be
              skipped, and every claim is saved permanently for both Client Authoriser and HR.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            <div className="space-y-2.5">
              {[
                "01 · Employee Web/PWA Submission",
                "02 · Local OCR (PDF + Image Receipts)",
                "03 · Level 1 Verifier Inspection",
              ].map((s) => (
                <div
                  key={s}
                  className="rounded-xl bg-[#090c1e] border border-white/10 px-4 py-3 text-xs font-medium text-slate-200"
                >
                  {s}
                </div>
              ))}
            </div>

            <div className="flex flex-col items-center justify-center py-6">
              <div className="h-28 w-28 rounded-3xl bg-gradient-to-br from-violet-600 via-indigo-600 to-cyan-500 p-[2px] shadow-[0_0_50px_-6px_rgba(124,58,237,0.85)]">
                <div className="h-full w-full rounded-[22px] bg-[#0a0d22] flex flex-col items-center justify-center text-center p-3">
                  <ShieldCheck className="h-8 w-8 text-cyan-300 mb-1" />
                  <span className="text-xs font-bold text-white">TripTally</span>
                  <span className="text-[10px] text-violet-300">Audit Engine</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-400 mt-3 text-center">
                SHA-256 Deduplication · Role Guards · Self-Approval Block
              </p>
            </div>

            <div className="space-y-2.5">
              {[
                "04 · Level 2 Client Authoriser Approval",
                "05–06 · HR Consolidation, PDF & Excel Pack",
                "07–09 · Finance Invoicing & Payment Closure",
              ].map((s) => (
                <div
                  key={s}
                  className="rounded-xl bg-[#090c1e] border border-emerald-500/25 px-4 py-3 text-xs font-medium text-emerald-200 flex items-center gap-2"
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  {s}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities 4-Card Row (Resq.io style) */}
      <section
        id="capabilities"
        className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: <ScanLine className="h-5 w-5 text-violet-300" />,
              title: "Local OCR & Fuel Checks",
              desc: "Reads PDFs & images locally, checks qty × rate vs total, and preserves both OCR and confirmed values.",
            },
            {
              icon: <Layers className="h-5 w-5 text-cyan-300" />,
              title: "Batch Freeze & Control",
              desc: "Consolidate client-authorised claims by cycle & client with mandatory total verification before freezing.",
            },
            {
              icon: <FileSpreadsheet className="h-5 w-5 text-emerald-300" />,
              title: "PDF Packs & Formula Excel",
              desc: "Server-built Excel workbooks with SUM formulas and merged consolidated PDF packs including all bills.",
            },
            {
              icon: <Lock className="h-5 w-5 text-amber-300" />,
              title: "Enterprise Security",
              desc: "Bcryptjs (12 rounds), HMAC HTTP-only cookies, 5-try lockout, magic-byte validation, and immutable audit logs.",
            },
          ].map((cap) => (
            <div key={cap.title} className="cosmic-card cosmic-card-hover rounded-2xl p-5 space-y-3">
              <div className="h-10 w-10 rounded-xl bg-violet-500/15 border border-violet-400/25 flex items-center justify-center">
                {cap.icon}
              </div>
              <h3 className="text-base font-semibold text-white">{cap.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{cap.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6 Role Portals Directory + CTA */}
      <section id="roles" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {[
              { role: "Employee Portal", mobile: "9000000006", desc: "Submit travel claims, upload/capture bills, confirm OCR, resubmit returned claims." },
              { role: "Verifier (Level 1)", mobile: "9000000003", desc: "Inspect assigned employees' bills inline, verify distance/fuel, approve or send back." },
              { role: "Client Authoriser (L2)", mobile: "9000000004", desc: "Authorise verifier-approved claims with evidence + full saved All Claims archive." },
              { role: "HR TADA Coordinator", mobile: "9000000002", desc: "11-screen post-auth suite: exceptions, duplicates, batch freeze, PDF & Excel exports." },
              { role: "Finance Team", mobile: "9000000005", desc: "Raise invoices against frozen batches, upload invoice PDFs, record partial/full payments." },
              { role: "Administrator", mobile: "9000000001", desc: "Manage users, employee/vehicle masters, 10th/25th claim cycles, and policy limits." },
            ].map((item) => (
              <div key={item.role} className="cosmic-card cosmic-card-hover rounded-2xl p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-white">{item.role}</h4>
                  <span className="font-mono text-[11px] text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded-md">
                    {item.mobile}
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 cosmic-card rounded-3xl p-8 flex flex-col items-center justify-center text-center relative overflow-hidden border border-violet-400/35">
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-violet-600/20 via-transparent to-cyan-500/15" />
            <div className="relative z-10 space-y-4">
              <div className="mx-auto h-14 w-14 rounded-2xl bg-violet-500/20 border border-violet-400/40 flex items-center justify-center shadow-glow-md">
                <Receipt className="h-7 w-7 text-cyan-300" />
              </div>
              <h3 className="text-2xl font-bold text-white">Ready to Launch TripTally?</h3>
              <p className="text-xs text-slate-300 max-w-xs mx-auto leading-relaxed">
                All 8 seed accounts are preloaded with default password{" "}
                <code className="text-cyan-300 bg-black/40 px-1.5 py-0.5 rounded">
                  TripTally@123
                </code>{" "}
                (enforces secure first-login password reset).
              </p>
              <div className="pt-2">
                <Link
                  href="/login"
                  className="cosmic-btn rounded-full px-7 py-3 text-sm font-semibold text-white inline-flex items-center gap-2"
                >
                  Sign In to Workspace <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-violet-500/15 py-6 text-center text-xs text-slate-500">
        TripTally v1.1 · Travel &amp; Daily Allowance Management System · Built for Secure Auditable Operations
      </footer>
    </div>
  );
}
