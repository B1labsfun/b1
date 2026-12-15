"use client";
import React, { useEffect, useState } from "react";
import { api, fmtDate, post, type Task } from "./api";
import { Btn, Card, Empty, ErrorNote, Spinner, StatusBadge, Title } from "./ui";

export default function TasksView({ tasks, refresh, focusId }: {
  tasks: Task[]; refresh: () => void; focusId?: string | number | null;
}) {
  const [detail, setDetail] = useState<Task | null>(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function open(id: string | number) {
    setLoading(true); setErr("");
    try { const d = await api<{ task: Task }>(`/api/tasks?id=${encodeURIComponent(String(id))}`); setDetail(d.task); }
    catch (ex: any) { setErr(ex.message); } finally { setLoading(false); }
  }
  useEffect(() => { if (focusId) open(focusId); /* eslint-disable-next-line */ }, [focusId]);
  // Poll while the open task is still running, with backoff
  // (5s -> 8s -> 12s -> 15s cap) and a pause while the tab is hidden,
  // so long tasks cost far fewer API invocations.
  useEffect(() => {
    if (!detail || !["queued", "running"].includes(detail.status)) return;
    let delay = 5000;
    let t: ReturnType<typeof setTimeout>;
    let stopped = false;
    const tick = async () => {
      if (stopped) return;
      if (document.visibilityState !== "hidden") {
        try {
          const d = await api<{ task: Task }>(`/api/tasks?id=${encodeURIComponent(String(detail.id))}`);
          if (stopped) return;
          setDetail(d.task);
          if (!["queued", "running"].includes(d.task.status)) { refresh(); return; }
        } catch { /* keep polling */ }
      }
      delay = Math.min(15000, Math.round(delay * 1.6));
      t = setTimeout(tick, delay);
    };
    t = setTimeout(tick, delay);
    return () => { stopped = true; clearTimeout(t); };
  }, [detail?.id, detail?.status, refresh]);

  async function act(action: string, extra: object = {}) {
    if (!detail) return; setErr("");
    try { await post("/api/tasks", { action, id: detail.id, ...extra }); refresh(); await open(detail.id); }
    catch (ex: any) { setErr(ex.message); }
  }

  return (
    <div>
      <Title sub="Every run, its steps, and its result in one place.">Tasks</Title>
      <ErrorNote msg={err} />
      {loading && <Spinner label="Loading task" />}
      {detail && (
        <Card className="mb-6 border-accent/40">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-semibold text-white">{detail.title || "Task"}</h2>
              <p className="mt-1 text-xs text-white/70">{detail.agent_slug} · {fmtDate(detail.created_at)} · {detail.credits_used ?? detail.credits_reserved ?? 0} credits</p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={detail.status} />
              <Btn variant="ghost" onClick={() => setDetail(null)}>Close</Btn>
            </div>
          </div>
          {detail.input && <p className="mt-4 rounded-xl bg-white/5 px-4 py-3 text-sm text-white/75">{detail.input}</p>}
          {!!detail.steps?.length && (
            <ol className="mt-4 space-y-2">
              {detail.steps.map((s, i) => (
                <li key={i} className="flex gap-3 text-sm">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${s.status === "done" ? "bg-emerald-400" : s.status === "failed" ? "bg-rose-400" : "bg-sky-400"}`} />
                  <span className="capitalize text-white/80">{s.step.replace(/_/g, " ")}</span>
                  {s.detail && <span className="text-white/70">{s.detail}</span>}
                </li>
              ))}
            </ol>
          )}
          {["queued", "running"].includes(detail.status) && <div className="mt-4"><Spinner label="Agent is working" /></div>}
          {detail.result && (
            <div className="mt-4 whitespace-pre-wrap rounded-xl border border-line bg-black/40 px-4 py-4 text-sm leading-relaxed text-white/85">{detail.result}</div>
          )}
          {detail.error && <p className="mt-4 text-sm text-rose-300">{detail.error}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            {["queued", "running"].includes(detail.status) && <Btn variant="ghost" onClick={() => act("cancel")}>Cancel task</Btn>}
            {detail.status === "failed" && <Btn onClick={() => act("retry")}>Retry task</Btn>}
            {detail.status === "completed" && <>
              <Btn variant="ghost" onClick={() => act("feedback", { rating: 1 })}>Helpful</Btn>
              <Btn variant="ghost" onClick={() => act("feedback", { rating: -1 })}>Not helpful</Btn>
              {detail.result && <Btn variant="ghost" onClick={() => navigator.clipboard?.writeText(detail.result || "")}>Copy result</Btn>}
            </>}
          </div>
        </Card>
      )}
      <div className="space-y-2">
        {tasks.map((t) => (
          <button key={t.id} onClick={() => open(t.id)}
            className="flex w-full items-center gap-3 rounded-xl border border-line bg-panel px-4 py-3.5 text-left hover:bg-white/5">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm text-white">{t.title || t.input || "Task"}</span>
              <span className="mt-0.5 block text-xs text-white/70">{t.agent_slug} · {fmtDate(t.created_at)} · {t.credits_used ?? 0} credits</span>
            </span>
            <StatusBadge status={t.status} />
          </button>
        ))}
        {!tasks.length && <Empty>No tasks yet. Start one from Overview.</Empty>}
      </div>
    </div>
  );
}
