"use client";
import React, { useState } from "react";
import { fmtDate, post } from "./api";
import { Badge, Btn, Card, Empty, ErrorNote, Input, StatusBadge, Title } from "./ui";
import { Field, Loading, Note, Select, Textarea, act, fmtNum, useLoad } from "./shared";

type Job = { id?: string | number; kind: string; status: string; credits_used?: number; result?: string; created_at?: string };
type MetalData = { jobs: Job[]; clusters?: { id: string; gpu?: string; status?: string; region?: string }[] };

export function MetalView({ refresh }: { refresh: () => void }) {
  const { data, err, setErr, loading, reload } = useLoad<MetalData>("/api/metal");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [kind, setKind] = useState("inference");
  const [input, setInput] = useState("Explain AI agents in one sentence");
  const cluster = data?.clusters?.[0];

  async function run() {
    await act(async () => {
      const d = await post<{ job: Job }>("/api/metal", { kind, input });
      setNote(`Compute job ${d.job?.status || "completed"}${d.job?.credits_used != null ? `, ${d.job.credits_used} credits used` : ""}.`);
    }, { setErr, setBusy, reload, refresh });
  }

  return (
    <div>
      <Title sub="Shared inference capacity that powers agent runs. Jobs spend credits from your balance.">Metal Compute</Title>
      <div className="mb-4 space-y-3"><ErrorNote msg={err} /><Note msg={note} /></div>
      <Card>
        <h2 className="font-semibold text-white">Run compute job</h2>
        <p className="mt-1 text-sm text-white/70">
          Cluster {cluster?.id || "b1-metal-1"} · {cluster?.gpu || "Shared inference pool"} · {cluster?.status || "online"}
          {cluster?.region ? ` · ${cluster.region}` : ""}
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-[220px_1fr]">
          <Field label="Job kind">
            <Select value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="inference">Inference</option>
              <option value="embedding">Embedding</option>
              <option value="batch">Batch summarize</option>
              <option value="benchmark">Benchmark</option>
            </Select>
          </Field>
          <Field label="Input">
            <Textarea rows={3} value={input} placeholder="Input for the job" onChange={(e) => setInput(e.target.value)} />
          </Field>
        </div>
        <Btn className="mt-4" disabled={busy || !input.trim()} onClick={run}>{busy ? "Running" : "Run job"}</Btn>
      </Card>

      <h2 className="mb-3 mt-8 text-lg font-semibold text-white">Jobs</h2>
      {loading ? <Loading label="Loading jobs" /> : (
        <div className="space-y-3">
          {(data?.jobs || []).map((j, i) => (
            <Card key={j.id ?? i}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium capitalize text-white">{j.kind}</span>
                <StatusBadge status={j.status} />
                <span className="text-xs text-white/70">{fmtNum(j.credits_used)} credits · {fmtDate(j.created_at)}</span>
              </div>
              {j.result && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-white/65">{String(j.result).slice(0, 600)}</p>}
            </Card>
          ))}
          {!data?.jobs?.length && <Empty>No jobs yet. Run your first compute job above.</Empty>}
        </div>
      )}
    </div>
  );
}

type PayLink = {
  id: string | number; title: string; amount: number | string; currency?: string;
  wallet_address?: string; payments?: number; confirmed?: number; active?: boolean; created_at?: string;
};

export function PayView() {
  const { data, err, setErr, loading, reload } = useLoad<{ links: PayLink[] }>("/api/pay");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [form, setForm] = useState({ title: "", amount: "", wallet_address: "" });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  async function create() {
    const ok = await act(async () => {
      const d = await post<{ link: PayLink; url?: string }>("/api/pay", {
        title: form.title.trim() || "Payment", amount: Number(form.amount),
        wallet_address: form.wallet_address.trim(), currency: "USDC",
      });
      setNote(`Payment link created: ${origin}${d.url || `/pay/${d.link?.id}`}`);
    }, { setErr, setBusy, reload });
    if (ok) setForm({ title: "", amount: "", wallet_address: "" });
  }
  async function toggle(l: PayLink) {
    await act(async () => {
      await post("/api/pay", { action: "toggle", id: l.id, active: l.active === false });
      setNote(l.active === false ? `Link activated: ${l.title}` : `Link paused: ${l.title}`);
    }, { setErr, setBusy, reload });
  }

  return (
    <div>
      <Title sub="Create payment links and verify receipts on Base. Payments settle in USDC to your wallet.">B1 Pay</Title>
      <div className="mb-4 space-y-3"><ErrorNote msg={err} /><Note msg={note} /></div>
      <Card>
        <h2 className="mb-4 font-semibold text-white">Create payment link</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Title"><Input value={form.title} maxLength={120} placeholder="Design work" onChange={(e) => set("title", e.target.value)} /></Field>
          <Field label="Amount in USDC"><Input type="number" min="0" step="any" value={form.amount} placeholder="25" onChange={(e) => set("amount", e.target.value)} /></Field>
          <Field label="Wallet address on Base"><Input value={form.wallet_address} maxLength={80} placeholder="0x..." onChange={(e) => set("wallet_address", e.target.value)} /></Field>
        </div>
        <Btn className="mt-4" disabled={busy || !(Number(form.amount) > 0) || !form.wallet_address.trim()} onClick={create}>
          {busy ? "Creating" : "Create link"}
        </Btn>
      </Card>

      <h2 className="mb-3 mt-8 text-lg font-semibold text-white">Links</h2>
      {loading ? <Loading label="Loading links" /> : (
        <div className="space-y-3">
          {(data?.links || []).map((l) => (
            <Card key={l.id} className="flex flex-wrap items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-white">{l.title} <span className="text-white/70">{l.amount} {l.currency || "USDC"}</span></p>
                <p className="mt-1 text-sm text-white/70">
                  {fmtNum(l.payments)} payments · {fmtNum(l.confirmed)} confirmed · {fmtDate(l.created_at)}
                </p>
                <a href={`/pay/${l.id}`} target="_blank" rel="noreferrer" className="mt-1 block break-all text-sm text-accent hover:underline">
                  {origin}/pay/{l.id}
                </a>
                {l.wallet_address && <p className="mt-1 break-all text-xs text-white/70">Wallet {l.wallet_address}</p>}
              </div>
              <div className="flex items-center gap-2">
                <Badge>{l.active === false ? "Paused" : "Active"}</Badge>
                <Btn variant="ghost" disabled={busy} onClick={() => toggle(l)}>{l.active === false ? "Activate" : "Pause"}</Btn>
              </div>
            </Card>
          ))}
          {!data?.links?.length && <Empty>No payment links yet. Create your first one above.</Empty>}
        </div>
      )}
    </div>
  );
}

type ApiKey = { id: string | number; name: string; prefix?: string; revoked?: boolean; created_at?: string; last_used_at?: string };

const sdkCode = `import { B1 } from "https://b1labsfun.my.id/sdk/b1.js";

const b1 = new B1(process.env.B1_API_KEY);

const { agents } = await b1.agents();
const routed = await b1.route("Map the market for us");
const { job } = await b1.compute("inference", "Summarize this brief");
const { bal } = await b1.balance();`;

const endpoints = [
  { method: "GET", path: "/api/v1/agents", label: "List specialist agents" },
  { method: "POST", path: "/api/v1/route", label: "Route a task to a specialist" },
  { method: "POST", path: "/api/v1/compute", label: "Run a compute job" },
  { method: "GET", path: "/api/v1/balance", label: "Check credits" },
];

export function DevelopersView() {
  const { data, err, setErr, loading, reload } = useLoad<{ keys: ApiKey[] }>("/api/keys");
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [freshKey, setFreshKey] = useState("");
  const [copied, setCopied] = useState("");

  async function create() {
    const ok = await act(async () => {
      const d = await post<{ api_key: string }>("/api/keys", { name: name.trim() || "API key" });
      setFreshKey(d.api_key || "");
    }, { setErr, setBusy, reload });
    if (ok) setName("");
  }
  async function revoke(k: ApiKey) {
    if (!window.confirm(`Revoke key ${k.name}? Apps using it will stop working.`)) return;
    await act(async () => { await post("/api/keys", { action: "revoke", id: k.id }); },
      { setErr, setBusy, reload });
  }

  return (
    <div>
      <Title sub="API keys and SDK access for building on B1. Keys are shown once and stored hashed.">Developers</Title>
      <div className="mb-4"><ErrorNote msg={err} /></div>
      <Card>
        <h2 className="mb-4 font-semibold text-white">API keys</h2>
        <div className="flex flex-wrap gap-3">
          <Input className="max-w-sm" value={name} maxLength={80} placeholder="Key name" onChange={(e) => setName(e.target.value)} />
          <Btn disabled={busy} onClick={create}>{busy ? "Working" : "Create key"}</Btn>
        </div>
        {freshKey && (
          <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3">
            <p className="text-sm font-medium text-amber-200">Copy your new key now. It will not be shown again.</p>
            <p className="mt-1 break-all font-mono text-sm text-white">{freshKey}</p>
            <Btn variant="ghost" className="mt-3" onClick={() => navigator.clipboard?.writeText(freshKey).catch(() => {})}>Copy key</Btn>
          </div>
        )}
        <div className="mt-5 space-y-2">
          {loading ? <Loading label="Loading keys" /> : (data?.keys || []).map((k) => (
            <div key={k.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-black/30 px-4 py-3">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-white">{k.name}</span>
                <span className="mt-0.5 block text-xs text-white/70">
                  {k.prefix ? `${k.prefix}...` : ""} · created {fmtDate(k.created_at)}
                  {k.last_used_at ? ` · last used ${fmtDate(k.last_used_at)}` : ""}
                </span>
              </span>
              <Badge>{k.revoked ? "Revoked" : "Active"}</Badge>
              {!k.revoked && <Btn variant="ghost" disabled={busy} onClick={() => revoke(k)}>Revoke</Btn>}
            </div>
          ))}
          {!loading && !data?.keys?.length && <Empty>No API keys yet. Create one above.</Empty>}
        </div>
      </Card>

      <Card className="mt-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-white">B1 SDK</h2>
            <p className="mt-1 text-sm text-white/60">One import, four calls. Your key travels in the x-api-key header.</p>
          </div>
          <a href="/sdk/b1.js" target="_blank" rel="noreferrer" className="text-sm font-medium text-accent hover:underline">Download b1.js</a>
          <Btn variant="ghost" onClick={() => { navigator.clipboard?.writeText(sdkCode).then(() => setCopied("sdk")).catch(() => {}); }}>
            {copied === "sdk" ? "Copied" : "Copy code"}
          </Btn>
        </div>
        <pre className="font-mono2 mt-4 overflow-x-auto rounded-xl border border-line bg-black/50 p-5 text-sm leading-6 text-white/85">{sdkCode}</pre>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {endpoints.map((e) => (
            <button key={e.path} type="button" onClick={() => { navigator.clipboard?.writeText(e.path).then(() => setCopied(e.path)).catch(() => {}); }}
              className="flex items-center gap-3 rounded-xl border border-line bg-black/30 px-4 py-3 text-left transition hover:border-accent/50">
              <span className="font-mono2 w-12 shrink-0 text-xs font-semibold text-emerald-300">{e.method}</span>
              <span className="min-w-0">
                <span className="font-mono2 block truncate text-sm text-white/90">{e.path}</span>
                <span className="block text-xs text-white/55">{copied === e.path ? "Copied" : e.label}</span>
              </span>
            </button>
          ))}
        </div>
        <p className="mt-4 text-sm leading-relaxed text-white/60">
          Route takes an input field. Compute takes kind and input fields, with kind set to inference, embedding, batch or benchmark.
          Rate limit is 60 requests per minute per IP.
        </p>
      </Card>
    </div>
  );
}

type Profile = { name?: string; email?: string; handle?: string | null; bio?: string; created_at?: string };

export function ProfilesView() {
  const { data, err, setErr, loading, reload } = useLoad<{ profile: Profile }>("/api/myprofile");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [form, setForm] = useState<{ name: string; handle: string; bio: string } | null>(null);
  const profile = data?.profile || {};
  const values = form || { name: profile.name || "", handle: profile.handle || "", bio: profile.bio || "" };
  const set = (k: string, v: string) => setForm({ ...values, [k]: v });

  async function save() {
    const ok = await act(async () => {
      await post("/api/myprofile", { name: values.name, handle: values.handle, bio: values.bio });
      setNote("Profile saved.");
    }, { setErr, setBusy, reload });
    if (ok) setForm(null);
  }

  return (
    <div>
      <Title sub="Your public builder profile on B1.">Profiles</Title>
      <div className="mb-4 space-y-3"><ErrorNote msg={err} /><Note msg={note} /></div>
      {loading ? <Loading label="Loading profile" /> : (
        <Card className="max-w-2xl">
          <h2 className="mb-4 font-semibold text-white">Public profile</h2>
          <div className="grid gap-4">
            <Field label="Name"><Input value={values.name} placeholder="Your name" onChange={(e) => set("name", e.target.value)} /></Field>
            <Field label="Handle"><Input value={values.handle} maxLength={32} placeholder="handle" onChange={(e) => set("handle", e.target.value)} /></Field>
            <Field label="Bio"><Textarea rows={3} maxLength={300} value={values.bio} placeholder="What you build with B1" onChange={(e) => set("bio", e.target.value)} /></Field>
          </div>
          <Btn className="mt-5" disabled={busy} onClick={save}>{busy ? "Saving" : "Save profile"}</Btn>
          {profile.handle && (
            <p className="mt-4 text-sm text-white/70">
              Public API:{" "}
              <a href={`/api/profiles?handle=${encodeURIComponent(profile.handle)}`} target="_blank" rel="noreferrer" className="break-all text-accent hover:underline">
                /api/profiles?handle={profile.handle}
              </a>
            </p>
          )}
          {profile.email && <p className="mt-2 text-sm text-white/70">{profile.email}{profile.created_at ? ` · joined ${fmtDate(profile.created_at)}` : ""}</p>}
        </Card>
      )}
    </div>
  );
}
