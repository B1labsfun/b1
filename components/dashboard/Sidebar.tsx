"use client";
import React from "react";
import {
  Bot, Coins, Cpu, FileText, Gauge, Heart, KeyRound, LayoutGrid, ListChecks,
  MessageSquare, ShieldCheck, Sparkles, UserRound, Wallet, Workflow, X,
  type LucideIcon,
} from "lucide-react";
import type { User } from "./api";

export type View =
  | "overview" | "chat" | "tasks" | "discover" | "favorites" | "studio"
  | "workflows" | "documents" | "metal" | "pay" | "developers" | "profiles"
  | "usage" | "plans" | "approvals" | "token" | "settings" | "admin";

const GROUPS: { label: string; items: { view: View; label: string; icon: LucideIcon; adminOnly?: boolean }[] }[] = [
  { label: "Workspace", items: [
    { view: "overview", label: "Overview", icon: LayoutGrid },
    { view: "chat", label: "AI Chat", icon: MessageSquare },
    { view: "tasks", label: "Tasks", icon: ListChecks },
  ]},
  { label: "Agents", items: [
    { view: "discover", label: "Discover Agents", icon: Bot },
    { view: "favorites", label: "Favorites", icon: Heart },
    { view: "studio", label: "Agent Studio", icon: Sparkles },
  ]},
  { label: "Platform", items: [
    { view: "workflows", label: "Workflows", icon: Workflow },
    { view: "documents", label: "Documents", icon: FileText },
    { view: "metal", label: "Metal Compute", icon: Cpu },
    { view: "pay", label: "B1 Pay", icon: Wallet },
    { view: "developers", label: "Developers", icon: KeyRound },
    { view: "profiles", label: "Profiles", icon: UserRound },
  ]},
  { label: "Account", items: [
    { view: "usage", label: "Usage", icon: Gauge },
    { view: "plans", label: "Plans", icon: Coins },
    { view: "approvals", label: "Approvals", icon: ShieldCheck },
    { view: "token", label: "Token and DAO", icon: Coins },
    { view: "settings", label: "Settings", icon: UserRound },
    { view: "admin", label: "Admin", icon: ShieldCheck, adminOnly: true },
  ]},
];

export default function Sidebar({ view, setView, user, balance, open, onClose, onLogout }: {
  view: View; setView: (v: View) => void; user: User; balance?: number;
  open: boolean; onClose: () => void; onLogout: () => void;
}) {
  return (
    <>
      {open && <button aria-label="Close menu" className="fixed inset-0 z-30 bg-black/70 lg:hidden" onClick={onClose} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-line bg-panel transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between px-5 py-5">
          <a href="/" className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/logo.png" alt="B1" className="h-11 w-auto object-contain" />
            <span>
            <span className="block text-base font-semibold text-white">Agents</span>
            <span className="mt-0.5 block text-xs text-white/70">Autonomous Intelligence</span></span>
          </a>
          <button className="text-white/60 lg:hidden" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-6">
          {GROUPS.map((g) => (
            <div key={g.label}>
              <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/35">{g.label}</p>
              <div className="space-y-1">
                {g.items.filter((i) => !i.adminOnly || user.role === "admin").map((i) => (
                  <button key={i.view} onClick={() => { setView(i.view); onClose(); }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${view === i.view ? "bg-accent/20 text-white" : "text-white/60 hover:bg-white/5 hover:text-white"}`}>
                    <i.icon size={18} className="shrink-0" />{i.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="border-t border-line p-4">
          <div className="rounded-xl bg-white/5 px-3.5 py-3">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/logo.png" alt="B1" className="h-7 w-auto shrink-0 object-contain" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">{user.name || user.email}</p>
                <p className="mt-0.5 truncate text-xs text-white/70">{user.email}</p>
              </div>
            </div>
            <p className="mt-2 text-xs text-white/60">Credit balance <span className="font-semibold text-white">{balance ?? "·"}</span></p>
          </div>
          <button onClick={onLogout} className="mt-3 w-full rounded-xl px-3 py-2 text-left text-sm text-white/60 hover:bg-white/5 hover:text-white">Sign out</button>
        </div>
      </aside>
    </>
  );
}
