"use client";
import React, { useState } from "react";
import { asList, fmtDate, post, type Agent } from "./api";
import { Badge, Btn, Card, Empty, ErrorNote, Input, StatusBadge, Title } from "./ui";
import { Field, Loading, Note, Select, Textarea, act, useLoad } from "./shared";

type StudioAgent = Agent & { version?: number; personality?: string; system_prompt?: string };
type StudioData = { agents: StudioAgent[]; tools: string[] };

export function StudioView({ refresh }: { refresh: () => void }) {
  const { data, err, setErr, loading, reload } = useLoad<StudioData>("/api/studio");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [form, setForm] = useState({ name: "", description: "", icon: "🤖", personality: "", system_prompt: "You are a helpful B1 custom agent.", credits_estimate: 5, published: false });
  const [tools, setTools] = useState<string[]>([]);
  const set = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  function startEdit(a: StudioAgent) {
    setEditSlug(a.slug); setNote("");
    setForm({
      name: a.name || "", description: a.description || "", icon: a.icon || "🤖",
      personality: a.personality || "", system_prompt: a.system_prompt || "You are a helpful B1 custom agent.",
      credits_estimate: a.credits_estimate || 5, published: !!a.published,
    });
    setTools(asList(a.tools));
  }
  function reset() {
    setEditSlug(""); setTools([]);
    setForm({ name: "", description: "", icon: "🤖", personality: "", system_prompt: "You are a helpful B1 custom agent.", credits_estimate: 5, published: false });
  }
  async function save() {
    const ok = await act(async () => {
      const d = await post<{ agent: StudioAgent }>("/api/studio", {
        action: editSlug ? "update" : "create", slug: editSlug, ...form,
        credits_estimate: Number(form.credits_estimate), tools, capabilities: [], examples: [],
      });
      setNote(`Agent saved: ${d.agent?.name || form.name}`);
    }, { setErr, setBusy, reload, refresh });
    if (ok) reset();
  }
  async function remove(a: StudioAgent) {
    if (!window.confirm(`Delete ${a.name}?`)) return;
    await act(async () => {
      await post("/api/studio", { action: "delete", slug: a.slug });
      setNote(`Agent deleted: ${a.name}`); if (editSlug === a.slug) reset();
    }, { setErr, setBusy, reload, refresh });
  }

  const agents = data?.agents || [];
  return (
    <div>
      <Title sub="Build your own agents with custom prompts and tools. They run in the same runtime and credit system.">Agent Studio</Title>
      <div className="mb-4 space-y-3"><ErrorNote msg={err} /><Note msg={note} /></div>
      {loading ? <Loading label="Loading studio" /> : (
        <>
          <div className="space-y-3">
            {agents.map((a) => (
              <Card key={a.slug} className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-white">{a.icon || "🤖"} {a.name}</p>
                  <p className="mt-1 text-sm text-white/70">{a.description || "No description yet."}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge>{a.published ? "Published" : "Private"}</Badge>
                    <Badge>Version {a.version || 1}</Badge>
                    <Badge>{a.credits_estimate || 5} credits per run</Badge>
                    {asList(a.tools).map((t) => <Badge key={t}>{t}</Badge>)}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Btn variant="ghost" disabled={busy} onClick={() => startEdit(a)}>Edit</Btn>
                  <Btn variant="ghost" disabled={busy} onClick={() => remove(a)}>Delete</Btn>
                </div>
              </Card>
            ))}
            {!agents.length && <Empty>No custom agents yet. Create your first one below.</Empty>}
          </div>

          <Card className="mt-6">
            <h2 className="mb-4 font-semibold text-white">{editSlug ? "Edit agent" : "Create agent"}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name"><Input value={form.name} maxLength={80} placeholder="My Research Helper" onChange={(e) => set("name", e.target.value)} /></Field>
              <Field label="Description"><Input value={form.description} maxLength={500} onChange={(e) => set("description", e.target.value)} /></Field>
              <Field label="Icon"><Input value={form.icon} maxLength={8} onChange={(e) => set("icon", e.target.value)} /></Field>
              <Field label="Personality"><Input value={form.personality} maxLength={300} placeholder="Direct, friendly, concise" onChange={(e) => set("personality", e.target.value)} /></Field>
              <Field label="Credits per run">
                <Input type="number" min={1} max={25} value={form.credits_estimate} onChange={(e) => set("credits_estimate", e.target.value)} />
              </Field>
            </div>
            <div className="mt-4">
              <Field label="System instructions">
                <Textarea rows={4} maxLength={3000} value={form.system_prompt} onChange={(e) => set("system_prompt", e.target.value)} />
              </Field>
            </div>
            {!!data?.tools?.length && (
              <div className="mt-4">
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-white/70">Tools</p>
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {data.tools.map((t) => (
                    <label key={t} className="flex items-center gap-2 text-sm text-white/75">
                      <input type="checkbox" className="h-4 w-4 accent-[#2F5BFF]" checked={tools.includes(t)}
                        onChange={(e) => setTools((cur) => e.target.checked ? [...cur, t] : cur.filter((x) => x !== t))} />
                      {t}
                    </label>
                  ))}
                </div>
              </div>
            )}
            <label className="mt-4 flex items-center gap-2 text-sm text-white/75">
              <input type="checkbox" className="h-4 w-4 accent-[#2F5BFF]" checked={form.published}
                onChange={(e) => set("published", e.target.checked)} />
              Publish to Discover
            </label>
            <div className="mt-5 flex gap-2">
              <Btn disabled={busy || !form.name.trim()} onClick={save}>{busy ? "Saving" : editSlug ? "Save new version" : "Create agent"}</Btn>
              {editSlug && <Btn variant="ghost" disabled={busy} onClick={reset}>Cancel</Btn>}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

type Step = { type: string; input: string; agent_slug?: string };
type Workflow = { id: string | number; name: string; steps?: Step[] | string; webhook_token?: string; created_at?: string };
type WorkflowRun = { id?: string | number; status: string; output?: unknown; created_at?: string };
type WorkflowsData = { workflows: Workflow[]; runs: WorkflowRun[] };
const WF_TYPES = ["ai", "agent", "calculator", "web_search", "http_get", "text", "condition"];

export function WorkflowsView({ agents }: { agents: Agent[] }) {
  const { data, err, setErr, loading, reload } = useLoad<WorkflowsData>("/api/workflows");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [name, setName] = useState("Research flow");
  const [steps, setSteps] = useState<Step[]>([
    { type: "calculator", input: "19*12" },
    { type: "ai", input: "Explain result {{prev}} briefly" },
  ]);
  const patch = (i: number, p: Partial<Step>) => setSteps((s) => s.map((x, j) => j === i ? { ...x, ...p } : x));
  const move = (i: number, d: number) => setSteps((s) => {
    const j = i + d; if (j < 0 || j >= s.length) return s;
    const next = [...s]; [next[i], next[j]] = [next[j], next[i]]; return next;
  });

  async function create() {
    const ok = await act(async () => {
      await post("/api/workflows", {
        name: name.trim() || "Workflow",
        steps: steps.map((n) => ({ type: n.type, input: n.input || "", ...(n.type === "agent" ? { agent_slug: n.agent_slug || "research-agent" } : {}) })),
      });
      setNote("Workflow created.");
    }, { setErr, setBusy, reload });
    if (ok) setName("");
  }
  async function run(w: Workflow) {
    await act(async () => {
      const d = await post<{ run: WorkflowRun }>("/api/workflows", { action: "run", id: w.id });
      setNote(`Workflow ${d.run?.status || "finished"}: ${w.name}`);
    }, { setErr, setBusy, reload });
  }
  async function remove(w: Workflow) {
    if (!window.confirm(`Delete workflow ${w.name}?`)) return;
    await act(async () => { await post("/api/workflows", { action: "delete", id: w.id }); setNote(`Workflow deleted: ${w.name}`); },
      { setErr, setBusy, reload });
  }
  function load(w: Workflow) {
    const raw = Array.isArray(w.steps) ? w.steps : (() => { try { return JSON.parse(w.steps || "[]"); } catch { return []; } })();
    if (Array.isArray(raw) && raw.length) {
      setSteps(raw.map((s: any) => ({ type: s.type || "ai", input: s.input || "", agent_slug: s.agent_slug || "" })));
      setName(w.name || ""); setNote(`Loaded ${w.name} into the canvas.`);
    }
  }

  return (
    <div>
      <Title sub="Chain steps together with handoffs. Use {{prev}} in a step input to pass the previous output along.">Workflows</Title>
      <div className="mb-4 space-y-3"><ErrorNote msg={err} /><Note msg={note} /></div>
      <Card>
        <h2 className="mb-1 font-semibold text-white">Workflow canvas</h2>
        <p className="mb-4 text-sm text-white/70">Agent steps hand off to an agent. A condition step with input contains:word skips the next step when it does not match.</p>
        <Field label="Workflow name"><Input value={name} maxLength={120} placeholder="Research flow" onChange={(e) => setName(e.target.value)} /></Field>
        <div className="mt-4 flex flex-wrap gap-2">
          {WF_TYPES.map((t) => (
            <Btn key={t} variant="ghost" onClick={() => setSteps((s) => [...s, { type: t, input: t === "condition" ? "contains:yes" : "", agent_slug: "research-agent" }])}>
              Add {t}
            </Btn>
          ))}
        </div>
        <div className="mt-4 space-y-3">
          {steps.map((n, i) => (
            <div key={i} className="rounded-xl border border-line bg-black/30 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-white">{i + 1}.</span>
                <Select className="max-w-[180px]" value={n.type} onChange={(e) => patch(i, { type: e.target.value })}>
                  {WF_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </Select>
                {n.type === "agent" && (
                  <Select className="max-w-[240px]" value={n.agent_slug || "research-agent"} onChange={(e) => patch(i, { agent_slug: e.target.value })}>
                    {agents.length
                      ? agents.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)
                      : <option value="research-agent">research-agent</option>}
                  </Select>
                )}
                <span className="ml-auto flex gap-1.5">
                  <Btn variant="ghost" onClick={() => move(i, -1)} aria-label="Move step up">Up</Btn>
                  <Btn variant="ghost" onClick={() => move(i, 1)} aria-label="Move step down">Down</Btn>
                  <Btn variant="ghost" onClick={() => setSteps((s) => s.filter((_, j) => j !== i))}>Remove</Btn>
                </span>
              </div>
              <Textarea className="mt-3" rows={2} value={n.input} placeholder="Step input, {{prev}} means the previous output"
                onChange={(e) => patch(i, { input: e.target.value })} />
            </div>
          ))}
          {!steps.length && <Empty>No steps yet. Add one above.</Empty>}
        </div>
        <Btn className="mt-5" disabled={busy || !steps.length} onClick={create}>{busy ? "Working" : "Save workflow"}</Btn>
      </Card>

      <h2 className="mb-3 mt-8 text-lg font-semibold text-white">Your workflows</h2>
      {loading ? <Loading label="Loading workflows" /> : (
        <div className="space-y-3">
          {(data?.workflows || []).map((w) => (
            <Card key={w.id}>
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-white">{w.name}</p>
                  <p className="mt-1 break-all text-xs text-white/70">
                    Webhook /api/webhook?token={w.webhook_token || "·"} · {fmtDate(w.created_at)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Btn disabled={busy} onClick={() => run(w)}>Run</Btn>
                  <Btn variant="ghost" disabled={busy} onClick={() => load(w)}>Load to canvas</Btn>
                  <Btn variant="ghost" disabled={busy} onClick={() => remove(w)}>Delete</Btn>
                </div>
              </div>
            </Card>
          ))}
          {!data?.workflows?.length && <Empty>No workflows yet. Build one on the canvas above.</Empty>}
        </div>
      )}

      {!!data?.runs?.length && (
        <>
          <h2 className="mb-3 mt-8 text-lg font-semibold text-white">Recent runs</h2>
          <Card>
            {data.runs.map((r, i) => (
              <div key={r.id ?? i} className="border-b border-line py-3 last:border-0">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={r.status} />
                  <span className="text-xs text-white/70">{fmtDate(r.created_at)}</span>
                </div>
                <p className="mt-1.5 break-words text-sm text-white/60">
                  {typeof r.output === "string" ? r.output.slice(0, 400) : JSON.stringify(r.output ?? "").slice(0, 400)}
                </p>
              </div>
            ))}
          </Card>
        </>
      )}
    </div>
  );
}
