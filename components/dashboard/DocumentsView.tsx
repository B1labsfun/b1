"use client";
import React, { useEffect, useState } from "react";
import { api, fmtDate, post, type Agent, type B1Document } from "./api";
import { Badge, Btn, Card, Empty, ErrorNote, Spinner, Title } from "./ui";

export default function DocumentsView({ agents, runTask }: {
  agents: Agent[]; runTask: (input: string, slug: string, documentId?: string | number) => Promise<void>;
}) {
  const [docs, setDocs] = useState<B1Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [attached, setAttached] = useState<B1Document | null>(null);
  const [input, setInput] = useState("");
  const [slug, setSlug] = useState("");

  async function load() {
    try { const d = await api<{ documents: B1Document[] }>("/api/documents"); setDocs(d.documents || []); }
    catch (ex: any) { setErr(ex.message); } finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; e.target.value = ""; if (!file) return;
    if (file.size > 10_000_000) { setErr("File is over 10MB."); return; }
    setBusy(true); setErr("");
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      let bin = ""; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      await post("/api/documents", { name: file.name, mime: file.type, dataBase64: btoa(bin) });
      await load();
    } catch (ex: any) { setErr(ex.message); } finally { setBusy(false); }
  }
  async function run() {
    if (!attached || !input.trim()) return; setBusy(true); setErr("");
    try { await runTask(input, slug || agents[0]?.slug || "", attached.id); setInput(""); setAttached(null); }
    catch (ex: any) { setErr(ex.message); } finally { setBusy(false); }
  }

  return (
    <div>
      <Title sub="Upload a file, then ask an agent to read, summarize, or analyze it.">Documents</Title>
      <Card>
        <h2 className="font-semibold text-white">Upload a document</h2>
        <p className="mt-1 text-sm text-white/70">PDF, TXT, MD, DOCX, or CSV. Up to 10MB.</p>
        <label className="mt-4 inline-block cursor-pointer rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/85">
          {busy ? "Working" : "Choose file"}
          <input type="file" accept=".pdf,.txt,.md,.docx,.csv" className="hidden" onChange={upload} disabled={busy} />
        </label>
        <div className="mt-3"><ErrorNote msg={err} /></div>
      </Card>

      {attached && (
        <Card className="mt-4 border-accent/40">
          <p className="text-sm text-white/70">Attached <span className="font-medium text-white">{attached.name}</span></p>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={3} maxLength={8000}
            placeholder="Summarize this document and list the key decisions"
            className="mt-3 w-full resize-none rounded-xl border border-line bg-black/40 px-4 py-3 text-sm text-white placeholder:text-white/35 outline-none focus:border-accent" />
          <div className="mt-3 flex flex-wrap gap-2">
            <select value={slug} onChange={(e) => setSlug(e.target.value)}
              className="rounded-xl border border-line bg-black/40 px-3 py-2 text-sm text-white outline-none">
              <option value="">Default agent</option>
              {agents.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
            </select>
            <Btn disabled={busy || !input.trim()} onClick={run}>Run with document</Btn>
            <Btn variant="ghost" onClick={() => setAttached(null)}>Detach</Btn>
          </div>
        </Card>
      )}

      <h2 className="mb-3 mt-8 text-lg font-semibold text-white">Your documents</h2>
      {loading ? <Spinner label="Loading documents" /> : (
        <div className="space-y-2">
          {docs.map((d) => (
            <div key={d.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-panel px-4 py-3.5">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-white">{d.name}</span>
                <span className="mt-0.5 block text-xs text-white/70">
                  {d.size ? `${Math.max(1, Math.round(d.size / 1024))} KB · ` : ""}{fmtDate(d.created_at)}
                </span>
              </span>
              <Badge>{d.status || "ready"}</Badge>
              <Btn variant="ghost" onClick={() => setAttached(d)}>Attach to task</Btn>
            </div>
          ))}
          {!docs.length && <Empty>No documents yet. Upload your first file above.</Empty>}
        </div>
      )}
    </div>
  );
}
