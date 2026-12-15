"use client";
import React from "react";
import { statusTone } from "./api";

export const Card = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <section className={`rounded-xl border border-line bg-panel p-5 ${className}`}>{children}</section>
);
export const Title = ({ children, sub }: { children: React.ReactNode; sub?: string }) => (
  <div className="mb-5">
    <h1 className="text-2xl font-semibold tracking-tight text-white">{children}</h1>
    {sub && <p className="mt-1 text-sm text-white/70">{sub}</p>}
  </div>
);
export const Badge = ({ children, tone }: { children: React.ReactNode; tone?: string }) => (
  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs capitalize ${tone || "border-white/15 bg-white/5 text-white/70"}`}>{children}</span>
);
export const StatusBadge = ({ status }: { status: string }) => <Badge tone={statusTone(status)}>{status}</Badge>;
export const Btn = (p: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" }) => {
  const { variant = "primary", className = "", ...rest } = p;
  return (
    <button {...rest} className={`${variant === "primary"
      ? "bg-accent text-white hover:bg-accent/85"
      : "border border-line bg-white/5 text-white/85 hover:bg-white/10"} rounded-xl px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${className}`} />
  );
};
export const Input = (p: React.InputHTMLAttributes<HTMLInputElement>) => (
  <input {...p} className={`w-full rounded-xl border border-line bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 outline-none focus:border-accent ${p.className || ""}`} />
);
export const ErrorNote = ({ msg }: { msg?: string }) =>
  msg ? <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">{msg}</p> : null;
export const Empty = ({ children }: { children: React.ReactNode }) => (
  <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-white/70">{children}</p>
);
export const Spinner = ({ label = "Loading" }: { label?: string }) => (
  <p className="flex items-center gap-2 text-sm text-white/70">
    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-white" />{label}
  </p>
);
