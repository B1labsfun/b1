"use client";
import React, { useMemo, useState } from "react";
import { asList, post, type Agent } from "./api";
import { Badge, Btn, Card, Empty, ErrorNote, Input, Title } from "./ui";
import { AgentCard } from "./Overview";

export default function AgentsView({ agents, favoritesOnly, refresh, runTask }: {
  agents: Agent[]; favoritesOnly?: boolean; refresh: () => void;
  runTask: (input: string, slug: string) => Promise<void>;
}) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [selected, setSelected] = useState<Agent | null>(null);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const cats = useMemo(() => ["All", ...Array.from(new Set(agents.map((a) => a.category || "General")))], [agents]);
  const list = agents.filter((a) =>
    (!favoritesOnly || a.favorite) &&
    (cat === "All" || (a.category || "General") === cat) &&
    (`${a.name} ${a.description || ""} ${a.category || ""}`.toLowerCase().includes(q.toLowerCase())));

  async function favorite(a: Agent) {
    try { await post("/api/favorites", { agent_slug: a.slug }); refresh(); }
    catch (ex: any) { setErr(ex.message); }
  }
  async function run() {
    if (!selected || !input.trim()) return;
    setBusy(true); setErr("");
    try { await runTask(input, selected.slug); setInput(""); setSelected(null); }
    catch (ex: any) { setErr(ex.message); } finally { setBusy(false); }
  }

  return (
    <div>
      <Title sub={favoritesOnly ? "Agents you saved for quick access." : "Find the right specialist and delegate in seconds."}>
        {favoritesOnly ? "Favorites" : "Discover Agents"}
      </Title>
      <div className="mb-5 flex flex-wrap gap-3">
        <Input className="max-w-sm" placeholder="Search agents" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="flex flex-wrap gap-2">
          {cats.map((c) => (
            <button key={c} onClick={() => setCat(c)}
              className={`rounded-full border px-3.5 py-2 text-sm capitalize ${cat === c ? "border-accent bg-accent/20 text-white" : "border-line text-white/60 hover:text-white"}`}>{c}</button>
          ))}
        </div>
      </div>
      <ErrorNote msg={err} />
      {selected && (
        <Card className="mb-5 border-accent/40">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><h2 className="text-lg font-semibold text-white">{selected.name}</h2>
            <p className="mt-1 max-w-2xl text-sm text-white/60">{selected.description}</p></div>
            <Btn variant="ghost" onClick={() => setSelected(null)}>Close</Btn>
          </div>
          {!!asList(selected.capabilities).length && (
            <div className="mt-4 flex flex-wrap gap-2">{asList(selected.capabilities).map((c) => <Badge key={c}>{c}</Badge>)}</div>
          )}
          {!!asList(selected.examples).length && (
            <div className="mt-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-white/70">Try an example</p>
              {asList(selected.examples).map((ex) => (
                <button key={ex} onClick={() => setInput(ex)} className="block w-full rounded-xl bg-white/5 px-4 py-2.5 text-left text-sm text-white/75 hover:bg-white/10">{ex}</button>
              ))}
            </div>
          )}
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={3} maxLength={8000}
            placeholder={`Describe the task for ${selected.name}`}
            className="mt-4 w-full resize-none rounded-xl border border-line bg-black/40 px-4 py-3 text-sm text-white placeholder:text-white/35 outline-none focus:border-accent" />
          <Btn className="mt-3" disabled={busy || !input.trim()} onClick={run}>{busy ? "Starting" : "Run task"}</Btn>
        </Card>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((a) => <AgentCard key={a.slug} agent={a} onFavorite={favorite} onRun={(ag) => { setSelected(ag); window.scrollTo({ top: 0, behavior: "smooth" }); }} />)}
      </div>
      {!list.length && <Empty>{favoritesOnly ? "No favorites yet. Save an agent from Discover." : "No agents match your search."}</Empty>}
    </div>
  );
}
