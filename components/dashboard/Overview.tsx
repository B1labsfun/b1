"use client";
import React, { useState } from "react";
import { ArrowRight, Coins, ListChecks, Sparkles } from "lucide-react";
import { post, fmtDate, type Agent, type Task, type Usage, type User } from "./api";
import { Badge, Btn, Card, Empty, ErrorNote, StatusBadge } from "./ui";
import type { View } from "./Sidebar";

export function AgentCard({ agent, onRun, onFavorite }: {
  agent: Agent; onRun: (a: Agent, example?: string) => void; onFavorite?: (a: Agent) => void;
}) {
  return (
    <Card className="flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-white">{agent.name}</h3>
          <p className="mt-0.5 text-xs capitalize text-white/70">{agent.category || "General"}{agent.is_custom ? " · Custom" : ""}</p>
        </div>
        <Badge>{agent.credits_estimate ?? 5} credits</Badge>
      </div>
      <p className="mt-3 flex-1 text-sm leading-relaxed text-white/60">{agent.description || "Ready to take on your task."}</p>
      <p className="mt-3 text-xs text-white/70">{agent.runs ?? 0} completed runs</p>
      <div className="mt-4 flex gap-2">
        <Btn className="flex-1" onClick={() => onRun(agent)}>Run task</Btn>
        {onFavorite && (
          <Btn variant="ghost" aria-label="Toggle favorite" onClick={() => onFavorite(agent)}>
            {agent.favorite ? "Saved" : "Save"}
          </Btn>
        )}
      </div>
    </Card>
  );
}

export default function Overview({ user, agents, tasks, usage, refresh, setView, openTask }: {
  user: User; agents: Agent[]; tasks: Task[]; usage: Usage | null;
  refresh: () => void; setView: (v: View) => void; openTask: (id: string | number) => void;
}) {
  const [input, setInput] = useState(() => typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("prompt") || "");
  const [agentSlug, setAgentSlug] = useState(() => typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("agent") || "");
  const [route, setRoute] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const selectedAgent = agents.find((a) => a.slug === (agentSlug || route?.agent_slug));
  const creditEstimate = selectedAgent ? Math.min(25, (selectedAgent.credits_estimate ?? 5) + Math.floor(input.length / 2000)) : null;
  const completed = tasks.filter((t) => t.status === "completed").length;
  const running = tasks.filter((t) => t.status === "running" || t.status === "queued").length;

  async function previewRoute(value: string) {
    if (value.trim().length < 8) { setRoute(null); return; }
    try { setRoute(await post("/api/route", { input: value })); } catch { setRoute(null); }
  }
  async function run(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const data = await post<{ task: Task }>("/api/tasks", {
        input, ...(agentSlug ? { agent_slug: agentSlug } : {}),
        idempotency_key: `web-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      });
      setInput(""); setRoute(null); refresh();
      if (data.task?.id) openTask(data.task.id); else setView("tasks");
    } catch (ex: any) { setErr(ex.message); } finally { setBusy(false); }
  }

  const stats = [
    { label: "Credit balance", value: usage?.balance ?? "·", icon: Coins },
    { label: "Tasks completed", value: completed, icon: ListChecks },
    { label: "Tasks in progress", value: running, icon: Sparkles },
    { label: "Credits consumed", value: usage?.total_consumed ?? "·", icon: Coins },
  ];

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight text-white">
        What should your agents do{user.name ? `, ${user.name.split(" ")[0]}` : ""}?
      </h1>
      <p className="mt-2 text-sm text-white/70">Describe the outcome. B1 routes it to the right agent and runs it for you.</p>

      <ol className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="How to run your first task">
        {[
          ["1", "Choose an agent", agentSlug ? selectedAgent?.name || "Agent selected" : "Auto route or pick a specialist"],
          ["2", "Edit the task", input.trim() ? "Task ready to review" : "Describe the outcome you want"],
          ["3", "Review credits", creditEstimate != null ? `${creditEstimate} credits estimated` : "Estimate appears after routing"],
          ["4", "Run and review", "Result and history stay in Tasks"],
        ].map(([n, title, body]) => (
          <li key={n} className="rounded-xl border border-line bg-panel p-4">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent/15 text-sm font-semibold text-accent">{n}</span>
            <p className="mt-3 font-medium text-white">{title}</p>
            <p className="mt-1 text-sm text-white/60">{body}</p>
          </li>
        ))}
      </ol>

      <form onSubmit={run} className="mt-6 rounded-xl border border-line bg-panel p-4">
        <textarea value={input} required maxLength={8000} rows={4}
          onChange={(e) => { setInput(e.target.value); previewRoute(e.target.value); }}
          placeholder="Research the latest Base ecosystem trends and summarize the strongest opportunities"
          className="w-full resize-none bg-transparent text-[15px] text-white placeholder:text-white/35 outline-none" />
        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <select value={agentSlug} onChange={(e) => setAgentSlug(e.target.value)}
            className="rounded-xl border border-line bg-black/40 px-3 py-2 text-sm text-white outline-none">
            <option value="">Auto route to best agent</option>
            {agents.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
          </select>
          {creditEstimate != null && input.trim() && (
            <span className="rounded-full border border-line px-3 py-1.5 text-xs text-white/75">{creditEstimate} credits estimated</span>
          )}
          {route && !agentSlug && (
            <span className="text-xs text-white/70">
              Routed to <span className="text-white">{agents.find((a) => a.slug === route.agent_slug)?.name || route.agent_slug}</span>
              {route.confidence != null && <> · {Math.round(route.confidence <= 1 ? route.confidence * 100 : route.confidence)}% confidence</>}
            </span>
          )}
          <Btn type="submit" disabled={busy || !input.trim()} className="ml-auto">
            {busy ? "Starting" : "Run task"} <ArrowRight size={16} className="ml-1 inline" />
          </Btn>
        </div>
        <div className="mt-3"><ErrorNote msg={err} /></div>
      </form>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <s.icon size={18} className="text-accent" />
            <p className="mt-3 text-2xl font-semibold text-white">{s.value}</p>
            <p className="mt-1 text-sm text-white/70">{s.label}</p>
          </Card>
        ))}
      </div>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">Recent tasks</h2>
        <button className="text-sm text-white/60 hover:text-white" onClick={() => setView("tasks")}>View all</button>
      </div>
      <div className="mt-3 space-y-2">
        {tasks.slice(0, 5).map((t) => (
          <button key={t.id} onClick={() => openTask(t.id)}
            className="flex w-full items-center gap-3 rounded-xl border border-line bg-panel px-4 py-3 text-left hover:bg-white/5">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm text-white">{t.title || t.input || "Task"}</span>
              <span className="mt-0.5 block text-xs text-white/70">{t.agent_slug} · {fmtDate(t.created_at)}</span>
            </span>
            <StatusBadge status={t.status} />
          </button>
        ))}
        {!tasks.length && <Empty>No tasks yet. Run your first task above.</Empty>}
      </div>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">Agents</h2>
        <button className="text-sm text-white/60 hover:text-white" onClick={() => setView("discover")}>Discover all</button>
      </div>
      <div className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {agents.slice(0, 6).map((a) => (
          <AgentCard key={a.slug} agent={a} onRun={(ag) => { setAgentSlug(ag.slug); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
        ))}
      </div>
    </div>
  );
}
