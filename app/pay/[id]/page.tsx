"use client";
import { use, useEffect, useState } from "react";
export default function Pay({ params }: { params: Promise<{ id: string }> }) { const { id } = use(params);
  const [link, setLink] = useState<any>(null); const [msg, setMsg] = useState("Loading payment");
  const [payer, setPayer] = useState(""); const [tx, setTx] = useState("");
  useEffect(() => { fetch(`/api/paylink?id=${id}`).then(r => r.json()).then(j => { if (j.ok) { setLink(j.data.link); setMsg(""); } else setMsg(j.error); }); }, [id]);
  async function submit() { setMsg("Verifying"); const r = await fetch(`/api/paylink?id=${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ payer, tx_hash: tx }) }); const j = await r.json(); setMsg(j.ok ? `Payment status: ${j.data.payment.status}` : j.error); }
  return <main className="grid min-h-screen place-items-center bg-ink px-4 text-white"><div className="w-full max-w-md rounded-xl border border-line bg-panel p-8">
    <img src="/assets/logo.png" alt="B1" className="h-10 w-auto object-contain" /><p className="mt-4 text-sm text-white/70">B1 Pay</p>
    {link && <><h1 className="mt-2 text-2xl font-semibold">{link.title}</h1><p className="mt-4 text-4xl font-bold">{link.amount} {link.currency}</p><p className="mt-2 text-white/60">{link.description}</p>
    {link.wallet_address && <p className="mt-4 break-all text-sm">Send to<br /><span className="text-white/60">{link.wallet_address}</span></p>}
    <input value={payer} onChange={e => setPayer(e.target.value)} placeholder="Your name or wallet" className="mt-4 w-full rounded-xl border border-line bg-black/40 p-3" />
    <input value={tx} onChange={e => setTx(e.target.value)} placeholder="Base transaction hash 0x" className="mt-3 w-full rounded-xl border border-line bg-black/40 p-3" />
    <button onClick={submit} className="mt-4 w-full rounded-xl bg-accent p-3 font-semibold">Verify payment on Base</button></>}
    {msg && <p className="mt-4 text-sm text-white/60">{msg}</p>}</div></main>;
}
