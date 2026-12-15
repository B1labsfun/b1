"use client";
import React, { useState } from "react";
import { ArrowUpRight, Send } from "lucide-react";
import GithubIcon from "./GithubIcon";
import { site } from "@/lib/content";

export default function ContactForm() {
  const [form, setForm] = useState({ email: "", topic: "general", message: "", website: "" });
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(""); setNote("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Message could not be sent");
      setNote("Message received. We will reply to your email.");
      setForm({ email: "", topic: "general", message: "", website: "" });
      if (navigator.doNotTrack !== "1") {
        navigator.sendBeacon?.("/api/events", new Blob([JSON.stringify({ event: "contact_submit", path: "/" })], { type: "application/json" }));
      }
    } catch (ex: any) {
      setErr(ex.message || "Message could not be sent");
    } finally {
      setBusy(false);
    }
  }

  const field = "mt-1.5 w-full rounded-xl border border-line bg-black/40 px-4 py-3 text-white outline-none placeholder:text-white/40 focus:border-accent";
  return (
    <section id="contact" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 py-20 lg:px-8">
      <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-[#8fb0ff]">Contact</p>
          <h2 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">Talk to B1</h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-white/65">
            Support, partnerships, press and security reports reach the B1 team through this form. Follow official updates on X and GitHub.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={site.xUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-line bg-panel px-5 py-3 font-medium text-white transition hover:border-accent/60">
              X {site.xHandle} <ArrowUpRight size={17} aria-hidden />
            </a>
            <a href={site.githubUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-line bg-panel px-5 py-3 font-medium text-white transition hover:border-accent/60">
              <GithubIcon size={18} /> GitHub {site.githubHandle} <ArrowUpRight size={17} aria-hidden />
            </a>
          </div>
          <p className="mt-5 text-sm leading-relaxed text-white/60">Never send passwords, seed phrases or private keys. B1 will never ask for them.</p>
        </div>
        <form onSubmit={submit} className="rounded-xl border border-line bg-panel p-6 sm:p-8">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="text-sm text-white/70">Email
              <input className={field} type="email" required maxLength={200} autoComplete="email" placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <label className="text-sm text-white/70">Topic
              <select className={field} value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })}>
                <option value="general">General</option>
                <option value="support">Support</option>
                <option value="partnership">Partnership</option>
                <option value="press">Press</option>
                <option value="security">Security</option>
              </select>
            </label>
          </div>
          <label className="mt-5 block text-sm text-white/70">Message
            <textarea className={field} required minLength={10} maxLength={3000} rows={6} placeholder="How can we help?" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </label>
          <label className="hidden" aria-hidden="true">Website
            <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
          </label>
          {err && <p role="alert" className="mt-4 text-sm text-rose-300">{err}</p>}
          {note && <p role="status" className="mt-4 text-sm text-emerald-300">{note}</p>}
          <button type="submit" disabled={busy} className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 font-semibold text-black transition hover:bg-[#8fb0ff] disabled:opacity-60 sm:w-auto">
            {busy ? "Sending" : "Send message"} <Send size={16} aria-hidden />
          </button>
        </form>
      </div>
    </section>
  );
}
