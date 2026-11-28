"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  MessageSquare,
  CheckCircle2,
  FileText,
  Layers,
  Receipt,
} from "lucide-react";
import { formatDateTime } from "@/lib/utils";

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  type: string;
  link: string | null;
  read: boolean;
  createdAt: string;
}

export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  async function load() {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const d = await res.json();
        setItems(d.notifications || []);
        setUnread(d.unreadCount || 0);
      }
    } catch {
      // ignore transient poll failures
    }
  }

  useEffect(() => {
    load();
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnread(0);
  }

  async function handleClickNotification(n: NotificationItem) {
    if (!n.read) {
      fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: n.id }),
      }).catch(() => {});
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      setUnread((u) => Math.max(0, u - 1));
    }
    setOpen(false);
    if (n.link) router.push(n.link);
  }

  function renderIcon(type: string) {
    switch (type) {
      case "MESSAGE":
        return <MessageSquare className="h-4 w-4 text-cyan-400" />;
      case "APPROVAL":
        return <CheckCircle2 className="h-4 w-4 text-emerald-400" />;
      case "BATCH":
        return <Layers className="h-4 w-4 text-violet-400" />;
      case "INVOICE":
        return <Receipt className="h-4 w-4 text-amber-400" />;
      default:
        return <FileText className="h-4 w-4 text-sky-400" />;
    }
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) load();
        }}
        aria-label="Notifications"
        title="Notifications"
        className="relative h-9 w-9 rounded-full border border-violet-400/30 bg-white/[0.05] hover:bg-violet-500/15 flex items-center justify-center text-slate-200 transition"
      >
        <Bell className="h-4 w-4 text-violet-400" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow-[0_0_10px_rgba(244,63,94,0.8)]">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 cosmic-card rounded-2xl border border-violet-400/35 shadow-2xl z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between bg-[#0a0d20]">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-cyan-300" />
              <span className="text-xs font-semibold text-white">
                Notifications {unread > 0 ? `(${unread} unread)` : ""}
              </span>
            </div>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-[11px] text-cyan-300 hover:underline inline-flex items-center gap-1"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-white/5">
            {items.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-slate-400">
                No notifications yet. You will be alerted on new messages, claim status updates,
                approvals, and invoices.
              </div>
            ) : (
              items.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleClickNotification(n)}
                  className={`w-full text-left px-4 py-3 hover:bg-white/[0.04] transition flex items-start gap-3 ${
                    !n.read ? "bg-violet-500/[0.08]" : ""
                  }`}
                >
                  <div className="mt-0.5 h-8 w-8 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center shrink-0">
                    {renderIcon(n.type)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-white truncate">{n.title}</p>
                      {!n.read && (
                        <span className="h-2 w-2 rounded-full bg-cyan-400 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{n.body}</p>
                    <p className="text-[10px] text-slate-500 mt-1">
                      {formatDateTime(n.createdAt)}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
