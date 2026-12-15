"use client";
import React, { useEffect, useRef, useState } from "react";
import { api, type Agent, type Conversation, type Message } from "./api";
import { Btn, Card, Empty, ErrorNote, Title } from "./ui";

export default function ChatView({ agents, refresh }: { agents: Agent[]; refresh: () => void }) {
  const [convs, setConvs] = useState<Conversation[]>([]);
  const [convId, setConvId] = useState<string | number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [slug, setSlug] = useState("");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const bottom = useRef<HTMLDivElement>(null);

  async function loadConvs() {
    try { const d = await api<{ conversations: Conversation[] }>("/api/chat"); setConvs(d.conversations || []); }
    catch (ex: any) { setErr(ex.message); }
  }
  useEffect(() => { loadConvs(); if (!slug && agents[0]) setSlug(agents[0].slug); /* eslint-disable-next-line */ }, [agents.length]);
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  async function openConv(id: string | number) {
    setErr("");
    try {
      const d = await api<{ messages: Message[] }>(`/api/chat?conversation_id=${encodeURIComponent(String(id))}`);
      setConvId(id); setMessages(d.messages || []);
    } catch (ex: any) { setErr(ex.message); }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const message = input.trim(); if (!message || busy) return;
    setInput(""); setBusy(true); setErr("");
    setMessages((m) => [...m, { role: "user", content: message }, { role: "assistant", content: "" }]);
    try {
      const res = await fetch("/api/chat", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, agent_slug: slug || undefined, conversation_id: convId || undefined, stream: true }),
      });
      const type = res.headers.get("content-type") || "";
      if (!res.ok || !type.includes("text/event-stream") || !res.body) {
        const body = await res.json().catch(() => null);
        if (!res.ok || body?.ok === false) throw new Error(body?.error || `Request failed (${res.status})`);
        const reply = body?.data?.reply || "";
        setMessages((m) => [...m.slice(0, -1), { role: "assistant", content: reply }]);
        if (body?.data?.conversation_id) setConvId(body.data.conversation_id);
      } else {
        const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = ""; let reply = "";
        for (;;) {
          const { done, value } = await reader.read(); if (done) break;
          buf += dec.decode(value, { stream: true });
          const parts = buf.split("\n\n"); buf = parts.pop() || "";
          for (const part of parts) {
            const ev = part.match(/^event: (.+)$/m)?.[1];
            const raw = part.match(/^data: (.+)$/m)?.[1]; if (!raw) continue;
            const data = JSON.parse(raw);
            if (ev === "meta" && data.conversation_id) setConvId(data.conversation_id);
            if (ev === "token") { reply += data.text || ""; setMessages((m) => [...m.slice(0, -1), { role: "assistant", content: reply }]); }
            if (ev === "done") { reply = data.reply || reply; setMessages((m) => [...m.slice(0, -1), { role: "assistant", content: reply }]); }
            if (ev === "error") throw new Error(data.error || "AI provider unavailable");
          }
        }
      }
      loadConvs(); refresh();
    } catch (ex: any) {
      setErr(ex.message);
      setMessages((m) => m.filter((x, i) => !(i === m.length - 1 && x.role === "assistant" && !x.content)));
    } finally { setBusy(false); }
  }

  return (
    <div>
      <Title sub="Talk with an agent directly. Replies stream as they are written.">AI Chat</Title>
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <Card className="h-fit">
          <Btn className="w-full" onClick={() => { setConvId(null); setMessages([]); }}>New conversation</Btn>
          <div className="mt-4 space-y-1">
            {convs.map((c) => (
              <button key={c.id} onClick={() => openConv(c.id)}
                className={`block w-full truncate rounded-lg px-3 py-2 text-left text-sm ${convId === c.id ? "bg-accent/20 text-white" : "text-white/60 hover:bg-white/5 hover:text-white"}`}>
                {c.title || "Conversation"}
              </button>
            ))}
            {!convs.length && <p className="px-1 py-3 text-sm text-white/70">No conversations yet.</p>}
          </div>
        </Card>
        <Card className="flex min-h-[540px] flex-col">
          <select value={slug} onChange={(e) => setSlug(e.target.value)}
            className="mb-4 w-fit rounded-xl border border-line bg-black/40 px-3 py-2 text-sm text-white outline-none">
            {agents.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
          </select>
          <div className="flex-1 space-y-4 overflow-y-auto pr-1">
            {!messages.length && <Empty>Ask anything. Pick an agent above, then send your first message.</Empty>}
            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                <div className={`max-w-[85%] whitespace-pre-wrap rounded-xl px-4 py-3 text-sm leading-relaxed ${m.role === "user" ? "bg-accent text-white" : "bg-white/5 text-white/85"}`}>
                  {m.content || "Thinking"}
                </div>
              </div>
            ))}
            <div ref={bottom} />
          </div>
          <div className="mt-4"><ErrorNote msg={err} /></div>
          <form onSubmit={send} className="mt-3 flex gap-2">
            <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={8000}
              placeholder="Message your agent"
              className="flex-1 rounded-xl border border-line bg-black/40 px-4 py-3 text-sm text-white placeholder:text-white/35 outline-none focus:border-accent" />
            <Btn type="submit" disabled={busy || !input.trim()}>{busy ? "Sending" : "Send"}</Btn>
          </form>
        </Card>
      </div>
    </div>
  );
}
