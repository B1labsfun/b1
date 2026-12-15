"use client";
import React, { useState } from "react";
import { post, type User } from "./api";
import { Btn, ErrorNote, Input } from "./ui";

export default function AuthPanel({ onAuthed }: { onAuthed: (u: User) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [company, setCompany] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const data = await post<{ user: User }>("/api/auth",
        mode === "register" ? { action: "register", name, email, password, company } : { action: "login", email, password, company });
      onAuthed(data.user);
    } catch (ex: any) { setErr(ex.message || "Something went wrong"); }
    finally { setBusy(false); }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-12">
      <a href="/" className="mb-8 flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/logo.png" alt="B1" className="h-10 w-auto object-contain" />
      </a>
      <h1 className="text-3xl font-semibold tracking-tight text-white">
        {mode === "login" ? "Welcome back" : "Create your account"}
      </h1>
      <p className="mt-2 text-sm text-white/70">
        {mode === "login" ? "Sign in to delegate work to your agents." : "Start with 100 trial credits. No card required."}
      </p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        {mode === "register" && (
          <label className="block text-sm text-white/70">Name
            <Input className="mt-1.5" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" />
          </label>
        )}
        <label className="block text-sm text-white/70">Email
          <Input className="mt-1.5" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
        </label>
        <label className="block text-sm text-white/70">Password
          <Input className="mt-1.5" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" autoComplete={mode === "login" ? "current-password" : "new-password"} />
        </label>
        <label className="hidden" aria-hidden="true">Company
          <input tabIndex={-1} autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} />
        </label>
        <ErrorNote msg={err} />
        <Btn type="submit" disabled={busy} className="w-full py-3">
          {busy ? "Please wait" : mode === "login" ? "Sign in" : "Create account"}
        </Btn>
      </form>
      <p className="mt-6 text-center text-sm text-white/70">
        {mode === "login" ? "New to B1? " : "Already have an account? "}
        <button className="font-medium text-white underline underline-offset-4" onClick={() => { setMode(mode === "login" ? "register" : "login"); setErr(""); }}>
          {mode === "login" ? "Create an account" : "Sign in"}
        </button>
      </p>
    </main>
  );
}
