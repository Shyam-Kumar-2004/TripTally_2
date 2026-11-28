"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import { Loader2, Eye, EyeOff } from "lucide-react";

export function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  className,
  disabled,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "success" | "warning";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}) {
  const variants = {
    primary: "cosmic-btn text-white font-medium",
    secondary:
      "bg-white/5 hover:bg-white/10 text-slate-100 border border-violet-400/25 hover:border-violet-400/45",
    ghost: "bg-transparent hover:bg-white/5 text-slate-300 hover:text-white",
    danger:
      "bg-rose-600/90 hover:bg-rose-500 text-white border border-rose-400/30 shadow-[0_0_18px_-4px_rgba(244,63,94,0.5)]",
    success:
      "bg-emerald-600/90 hover:bg-emerald-500 text-white border border-emerald-400/30 shadow-[0_0_18px_-4px_rgba(16,185,129,0.5)]",
    warning:
      "bg-amber-600/90 hover:bg-amber-500 text-white border border-amber-400/30 shadow-[0_0_18px_-4px_rgba(245,158,11,0.45)]",
  };

  const sizes = {
    sm: "h-8 px-3 text-xs rounded-lg gap-1.5",
    md: "h-10 px-4 text-sm rounded-xl gap-2",
    lg: "h-12 px-6 text-sm rounded-full gap-2",
  };

  return (
    <button
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap transition-all disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Card({
  children,
  className,
  hover = false,
}: {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return (
    <div
      className={cn(
        "cosmic-card rounded-2xl p-5",
        hover && "cosmic-card-hover",
        className
      )}
    >
      {children}
    </div>
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "cosmic-input w-full rounded-xl px-3.5 py-2.5 text-sm placeholder:text-slate-500",
        className
      )}
      {...props}
    />
  );
}

export function PasswordInput({
  className,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative w-full">
      <input
        type={visible ? "text" : "password"}
        className={cn(
          "cosmic-input w-full rounded-xl px-3.5 py-2.5 pr-10 text-sm placeholder:text-slate-500",
          className
        )}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        title={visible ? "Hide password" : "Show password"}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-violet-400 transition p-0.5"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "cosmic-input w-full rounded-xl px-3.5 py-2.5 text-sm bg-[#070916]",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "cosmic-input w-full rounded-xl px-3.5 py-2.5 text-sm placeholder:text-slate-500 min-h-[84px]",
        className
      )}
      {...props}
    />
  );
}

export function KpiCard({
  title,
  value,
  subtitle,
  icon,
  accent = "violet",
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  accent?: "violet" | "emerald" | "cyan" | "amber" | "rose";
}) {
  const accentMap = {
    violet: "bg-violet-500/20 text-violet-300 border-violet-400/30 shadow-[0_0_20px_-4px_rgba(139,92,246,0.65)]",
    emerald: "bg-emerald-500/20 text-emerald-300 border-emerald-400/30 shadow-[0_0_20px_-4px_rgba(16,185,129,0.55)]",
    cyan: "bg-cyan-500/20 text-cyan-300 border-cyan-400/30 shadow-[0_0_20px_-4px_rgba(34,211,238,0.55)]",
    amber: "bg-amber-500/20 text-amber-300 border-amber-400/30 shadow-[0_0_20px_-4px_rgba(245,158,11,0.55)]",
    rose: "bg-rose-500/20 text-rose-300 border-rose-400/30 shadow-[0_0_20px_-4px_rgba(244,63,94,0.55)]",
  };

  return (
    <div className="cosmic-card cosmic-card-hover rounded-2xl p-5 flex items-center gap-4">
      <div
        className={cn(
          "h-12 w-12 shrink-0 rounded-full border flex items-center justify-center",
          accentMap[accent]
        )}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-400 truncate">
          {title}
        </p>
        <p className="text-2xl font-bold text-white mt-0.5 truncate">{value}</p>
        {subtitle && <p className="text-xs text-slate-400 mt-0.5 truncate">{subtitle}</p>}
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="cosmic-card rounded-2xl p-10 text-center flex flex-col items-center justify-center gap-3">
      <div className="h-14 w-14 rounded-2xl bg-violet-500/15 border border-violet-400/25 flex items-center justify-center text-violet-300">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-white">{title}</h3>
      <p className="text-sm text-slate-400 max-w-md">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
