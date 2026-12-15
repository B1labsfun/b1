"use client";
import React, { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import { Spinner } from "./ui";

// Load one API resource on mount and expose a reload for after mutations.
export function useLoad<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    try { setData(await api<T>(path)); setErr(""); }
    catch (ex: any) { setErr(ex?.message || "Request failed"); }
    finally { setLoading(false); }
  }, [path]);
  useEffect(() => { reload(); }, [reload]);
  return { data, err, setErr, loading, reload };
}

export const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-white/70">{label}</span>
    {children}
  </label>
);

export const Textarea = (p: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea {...p} className={`w-full resize-y rounded-xl border border-line bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 outline-none focus:border-accent ${p.className || ""}`} />
);

export const Select = (p: React.SelectHTMLAttributes<HTMLSelectElement>) => (
  <select {...p} className={`w-full rounded-xl border border-line bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none focus:border-accent ${p.className || ""}`} />
);

export const Note = ({ msg }: { msg?: string }) =>
  msg ? <p role="status" className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">{msg}</p> : null;

export const Loading = ({ label }: { label: string }) => (
  <div className="py-10"><Spinner label={label} /></div>
);

export const fmtNum = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n.toLocaleString() : "0";
};

// Run a mutation, surface errors, and reload the view data afterwards.
export async function act(
  fn: () => Promise<unknown>,
  opts: { setErr: (s: string) => void; setBusy?: (b: boolean) => void; reload?: () => Promise<void>; refresh?: () => void },
) {
  opts.setBusy?.(true); opts.setErr("");
  try { await fn(); await opts.reload?.(); opts.refresh?.(); return true; }
  catch (ex: any) { opts.setErr(ex?.message || "Request failed"); return false; }
  finally { opts.setBusy?.(false); }
}
