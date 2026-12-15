"use client";
// Client for the existing B1 API. Every endpoint replies with the envelope
// { ok: true, data } or { ok: false, error } (see legacy lib/core.js send()).
export type User = { id: string | number; email: string; name?: string; role?: string; plan_id?: string; created_at?: string };
export type Agent = {
  slug: string; name: string; description?: string; category?: string; icon?: string;
  capabilities?: string[] | string; tools?: string[] | string; examples?: string[] | string;
  credits_estimate?: number; published?: boolean; is_custom?: boolean; mine?: boolean;
  favorite?: boolean; runs?: number;
};
export type Task = {
  id: string | number; title?: string; input?: string; status: string; agent_slug?: string;
  credits_used?: number; credits_reserved?: number; result?: string; error?: string;
  provider?: string; created_at?: string; finished_at?: string;
  steps?: { step: string; status: string; detail?: string; created_at?: string }[];
};
export type Usage = {
  balance: number; trial_credits: number; total_consumed: number;
  by_agent: { agent_slug: string; tasks: number; credits: number }[];
  ledger: { kind: string; credits: number; note?: string; created_at?: string }[];
};
export type B1Document = { id: string | number; name: string; mime?: string; size?: number; status?: string; created_at?: string };
export type Conversation = { id: string | number; title?: string; agent_slug?: string; created_at?: string };
export type Message = { role: string; content: string; created_at?: string };

export async function api<T = any>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    ...init,
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || body?.ok === false) throw new Error(body?.error || `Request failed (${res.status})`);
  return (body?.data ?? body) as T;
}
export const post = <T = any>(path: string, data: unknown) =>
  api<T>(path, { method: "POST", body: JSON.stringify(data) });

export const asList = (v: unknown): string[] => {
  if (Array.isArray(v)) return v.map(String);
  if (typeof v === "string") { try { const p = JSON.parse(v); return Array.isArray(p) ? p.map(String) : [v]; } catch { return v ? [v] : []; } }
  return [];
};
export const fmtDate = (v?: string) => (v ? new Date(v).toLocaleString() : "·");
export const statusTone = (s: string) =>
  s === "completed" ? "text-emerald-300 border-emerald-400/30 bg-emerald-400/10"
  : s === "failed" || s === "cancelled" ? "text-rose-300 border-rose-400/30 bg-rose-400/10"
  : s === "running" || s === "queued" ? "text-sky-300 border-sky-400/30 bg-sky-400/10"
  : "text-white/70 border-white/15 bg-white/5";
