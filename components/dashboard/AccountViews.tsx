"use client";
import React, { useEffect, useState } from "react";
import { api, asList, fmtDate, post, type User } from "./api";
import { Badge, Btn, Card, Empty, ErrorNote, Input, StatusBadge, Title } from "./ui";
import { Field, Loading, Note, Select, Textarea, act, fmtNum, useLoad } from "./shared";

type Plan = { id: string; name: string; price_usd: number | string; credits: number; features?: string[] | string };
type Order = { id: string | number; plan_id: string; amount_usd: number | string; status: string; payment_link_id?: string | number | null; created_at?: string };
type PlansData = { plans: Plan[]; orders: Order[]; current_plan?: string; note?: string; treasury_configured?: boolean };

export function PlansView({ refresh }: { refresh: () => void }) {
  const { data, err, setErr, loading, reload } = useLoad<PlansData>("/api/plans");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [tx, setTx] = useState<Record<string, string>>({});

  async function checkout(plan: Plan) {
    await act(async () => {
      const d = await post<{ instructions?: string; pay_url?: string | null }>("/api/plans", { action: "checkout", plan_id: plan.id });
      setNote(d.instructions || `Checkout order created for ${plan.name}.`);
    }, { setErr, setBusy, reload });
  }
  async function confirm(order: Order) {
    await act(async () => {
      const d = await post<{ plan: string; credits_granted: number }>("/api/plans",
        { action: "confirm_tx", order_id: order.id, tx_hash: (tx[String(order.id)] || "").trim() });
      setNote(`Activated ${d.plan}, plus ${fmtNum(d.credits_granted)} credits.`);
    }, { setErr, setBusy, reload, refresh });
  }

  return (
    <div>
      <Title sub="Top up internal credits with Builder or Pro. Credits are internal platform units, not a cryptocurrency.">Plans</Title>
      <div className="mb-4 space-y-3"><ErrorNote msg={err} /><Note msg={note} /></div>
      {loading ? <Loading label="Loading plans" /> : (
        <>
          {data?.note && <p className="mb-5 max-w-3xl text-sm leading-relaxed text-white/70">{data.note}</p>}
          <div className="grid gap-4 md:grid-cols-3">
            {(data?.plans || []).map((pl) => (
              <Card key={pl.id} className="flex flex-col">
                <h2 className="font-semibold text-white">{pl.name}</h2>
                <p className="mt-3 text-3xl font-semibold text-white">
                  {Number(pl.price_usd) > 0 ? `$${pl.price_usd}` : "Free"}
                </p>
                <p className="mt-1 text-sm text-white/70">{fmtNum(pl.credits)} internal credits</p>
                <ul className="mt-4 flex-1 space-y-1.5 text-sm text-white/70">
                  {asList(pl.features).map((f) => <li key={f}>{f}</li>)}
                </ul>
                <div className="mt-5">
                  {data?.current_plan === pl.id
                    ? <Badge tone="border-accent/40 bg-accent/15 text-white">Current plan</Badge>
                    : Number(pl.price_usd) > 0
                      ? <Btn disabled={busy} onClick={() => checkout(pl)}>{busy ? "Working" : "Checkout"}</Btn>
                      : null}
                </div>
              </Card>
            ))}
            {!data?.plans?.length && <Empty>No plans available right now.</Empty>}
          </div>

          {!!data?.orders?.length && (
            <>
              <h2 className="mb-3 mt-8 text-lg font-semibold text-white">Checkout orders</h2>
              <div className="space-y-3">
                {data.orders.map((o) => (
                  <Card key={o.id}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium capitalize text-white">{o.plan_id}</span>
                      <span className="text-sm text-white/70">${o.amount_usd}</span>
                      <StatusBadge status={o.status} />
                      <span className="text-xs text-white/70">{fmtDate(o.created_at)}</span>
                    </div>
                    {o.status === "pending" && (
                      <div className="mt-3 flex flex-wrap gap-3">
                        <Input className="max-w-md" placeholder="Base tx hash after paying"
                          value={tx[String(o.id)] || ""}
                          onChange={(e) => setTx((cur) => ({ ...cur, [String(o.id)]: e.target.value }))} />
                        <Btn disabled={busy || !(tx[String(o.id)] || "").trim()} onClick={() => confirm(o)}>
                          Confirm tx and activate
                        </Btn>
                        {o.payment_link_id != null && (
                          <a href={`/pay/${o.payment_link_id}`} target="_blank" rel="noreferrer"
                            className="self-center text-sm text-accent hover:underline">Open pay link</a>
                        )}
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

type Approval = { id: string | number; action: string; status: string; payload?: unknown; result?: string; created_at?: string };

export function ApprovalsView({ refresh }: { refresh: () => void }) {
  const { data, err, setErr, loading, reload } = useLoad<{ approvals: Approval[] }>("/api/approvals");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [form, setForm] = useState({ action: "publish_agent", slug: "", amount: "", wallet: "" });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function request() {
    const payload = form.action === "publish_agent"
      ? { slug: form.slug.trim() }
      : { title: form.slug.trim(), amount: Number(form.amount), wallet_address: form.wallet.trim() };
    const ok = await act(async () => {
      await post("/api/approvals", { action: "request", request_action: form.action, payload });
      setNote("Approval request created. Review it below to approve or reject.");
    }, { setErr, setBusy, reload });
    if (ok) setForm((f) => ({ ...f, slug: "", amount: "", wallet: "" }));
  }
  async function decide(a: Approval, approve: boolean) {
    await act(async () => {
      const d = await post<{ approval: Approval }>("/api/approvals", { action: "decide", id: a.id, approve });
      setNote(`${d.approval?.status || "Decided"}${d.approval?.result ? `: ${d.approval.result}` : ""}`);
    }, { setErr, setBusy, reload, refresh });
  }

  return (
    <div>
      <Title sub="External actions are created as pending requests and only execute when you approve them here.">Approvals</Title>
      <div className="mb-4 space-y-3"><ErrorNote msg={err} /><Note msg={note} /></div>
      <Card>
        <h2 className="mb-4 font-semibold text-white">Request approval</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Action">
            <Select value={form.action} onChange={(e) => set("action", e.target.value)}>
              <option value="publish_agent">Publish my custom agent</option>
              <option value="create_pay_link">Create payment link</option>
            </Select>
          </Field>
          <Field label={form.action === "publish_agent" ? "Agent slug" : "Payment title"}>
            <Input value={form.slug} placeholder={form.action === "publish_agent" ? "custom-my-agent" : "Design work"}
              onChange={(e) => set("slug", e.target.value)} />
          </Field>
          {form.action === "create_pay_link" && (
            <>
              <Field label="Amount in USDC">
                <Input type="number" min="0" step="any" value={form.amount} onChange={(e) => set("amount", e.target.value)} />
              </Field>
              <Field label="Wallet address">
                <Input value={form.wallet} placeholder="0x..." onChange={(e) => set("wallet", e.target.value)} />
              </Field>
            </>
          )}
        </div>
        <Btn className="mt-4" disabled={busy || !form.slug.trim()} onClick={request}>{busy ? "Working" : "Create request"}</Btn>
      </Card>

      <h2 className="mb-3 mt-8 text-lg font-semibold text-white">Requests</h2>
      {loading ? <Loading label="Loading approvals" /> : (
        <div className="space-y-3">
          {(data?.approvals || []).map((a) => (
            <Card key={a.id}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-white">{a.action}</span>
                <StatusBadge status={a.status} />
                <span className="text-xs text-white/70">{fmtDate(a.created_at)}</span>
              </div>
              <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-words rounded-xl bg-black/50 p-3 text-xs text-white/70">
                {JSON.stringify(a.payload ?? {}, null, 2)}
              </pre>
              {a.result && <p className="mt-2 text-sm text-white/60">{a.result}</p>}
              {a.status === "pending" && (
                <div className="mt-3 flex gap-2">
                  <Btn disabled={busy} onClick={() => decide(a, true)}>Approve and execute</Btn>
                  <Btn variant="ghost" disabled={busy} onClick={() => decide(a, false)}>Reject</Btn>
                </div>
              )}
            </Card>
          ))}
          {!data?.approvals?.length && <Empty>No approval requests yet.</Empty>}
        </div>
      )}
    </div>
  );
}

type Proposal = { id: string | number; title: string; body?: string; status: string; votes_for: number; votes_against: number; my_vote?: string | null };
type Lock = { id: string | number; credits: number; days: number; status: string; unlock_at?: string };
type TokenData = {
  token?: { note?: string }; dao?: { note?: string }; staking?: { note?: string };
  proposals: Proposal[]; locks: Lock[]; balance?: number;
};

export function TokenView({ refresh }: { refresh: () => void }) {
  const { data, err, setErr, loading, reload } = useLoad<TokenData>("/api/token");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [prop, setProp] = useState({ title: "", body: "" });
  const [lock, setLock] = useState({ credits: "", days: "30" });

  async function propose() {
    const ok = await act(async () => {
      await post("/api/token", { action: "propose", title: prop.title, body: prop.body });
      setNote("Proposal created.");
    }, { setErr, setBusy, reload });
    if (ok) setProp({ title: "", body: "" });
  }
  async function vote(p: Proposal, v: "for" | "against") {
    await act(async () => {
      await post("/api/token", { action: "vote", proposal_id: p.id, vote: v });
      setNote(`Vote recorded ${v} ${p.title}.`);
    }, { setErr, setBusy, reload });
  }
  async function createLock() {
    const ok = await act(async () => {
      await post("/api/token", { action: "lock", credits: Number(lock.credits), days: Number(lock.days) });
      setNote("Credits locked.");
    }, { setErr, setBusy, reload, refresh });
    if (ok) setLock((l) => ({ ...l, credits: "" }));
  }
  async function unlock(l: Lock) {
    await act(async () => {
      const d = await post<{ unlocked: number }>("/api/token", { action: "unlock", id: l.id });
      setNote(`Unlocked ${fmtNum(d.unlocked)} credits.`);
    }, { setErr, setBusy, reload, refresh });
  }

  return (
    <div>
      <Title sub="DAO signaling and internal credit locks. No token has launched yet.">Token and DAO</Title>
      <div className="mb-4 space-y-3"><ErrorNote msg={err} /><Note msg={note} /></div>
      {loading ? <Loading label="Loading token and DAO" /> : (
        <div className="space-y-4">
          <Card>
            <h2 className="font-semibold text-white">B1 Token, not launched</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/60">{data?.token?.note || "No B1 token has been launched."}</p>
          </Card>

          <Card>
            <h2 className="font-semibold text-white">DAO proposals</h2>
            <p className="mt-1 text-sm text-white/70">{data?.dao?.note || "Internal community signaling, one vote per account."}</p>
            <div className="mt-4 grid gap-4">
              <Field label="Proposal title">
                <Input value={prop.title} maxLength={140} placeholder="Proposal title" onChange={(e) => setProp({ ...prop, title: e.target.value })} />
              </Field>
              <Field label="Proposal details">
                <Textarea rows={3} value={prop.body} placeholder="What should B1 do, and why" onChange={(e) => setProp({ ...prop, body: e.target.value })} />
              </Field>
            </div>
            <Btn className="mt-4" disabled={busy || !prop.title.trim()} onClick={propose}>{busy ? "Working" : "Create proposal"}</Btn>
            <div className="mt-6 space-y-3">
              {(data?.proposals || []).map((p) => (
                <div key={p.id} className="rounded-xl border border-line bg-black/30 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-white">{p.title}</span>
                    <StatusBadge status={p.status} />
                  </div>
                  {p.body && <p className="mt-1.5 whitespace-pre-wrap text-sm text-white/60">{p.body}</p>}
                  <p className="mt-2 text-sm text-white/70">
                    For {fmtNum(p.votes_for)} · Against {fmtNum(p.votes_against)}
                    {p.my_vote ? ` · You voted ${p.my_vote}` : ""}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Btn variant="ghost" disabled={busy} onClick={() => vote(p, "for")}>Vote for</Btn>
                    <Btn variant="ghost" disabled={busy} onClick={() => vote(p, "against")}>Vote against</Btn>
                  </div>
                </div>
              ))}
              {!data?.proposals?.length && <Empty>No proposals yet. Create the first one above.</Empty>}
            </div>
          </Card>

          <Card>
            <h2 className="font-semibold text-white">Credit lock</h2>
            <p className="mt-1 text-sm text-white/70">
              {data?.staking?.note || "Locking internal credits pays no yield."} Balance: {fmtNum(data?.balance)} credits.
            </p>
            <div className="mt-4 flex flex-wrap items-end gap-3">
              <div className="w-44">
                <Field label="Credits to lock">
                  <Input type="number" min="1" value={lock.credits} placeholder="100" onChange={(e) => setLock({ ...lock, credits: e.target.value })} />
                </Field>
              </div>
              <div className="w-40">
                <Field label="Duration">
                  <Select value={lock.days} onChange={(e) => setLock({ ...lock, days: e.target.value })}>
                    <option value="7">7 days</option>
                    <option value="30">30 days</option>
                    <option value="90">90 days</option>
                  </Select>
                </Field>
              </div>
              <Btn disabled={busy || !(Number(lock.credits) > 0)} onClick={createLock}>{busy ? "Working" : "Lock credits"}</Btn>
            </div>
            <div className="mt-5 space-y-2">
              {(data?.locks || []).map((l) => (
                <div key={l.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-black/30 px-4 py-3 text-sm">
                  <span className="font-medium text-white">{fmtNum(l.credits)} credits</span>
                  <span className="text-white/70">{l.days} days</span>
                  <StatusBadge status={l.status} />
                  <span className="text-white/70">Unlock {fmtDate(l.unlock_at)}</span>
                  {l.status === "locked" && (
                    <Btn variant="ghost" className="ml-auto" disabled={busy} onClick={() => unlock(l)}>Unlock</Btn>
                  )}
                </div>
              ))}
              {!data?.locks?.length && <Empty>No credit locks yet.</Empty>}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

type AdminData = {
  users: number; tasks: number; credits_consumed: number;
  agents: { slug: string; name: string; published?: boolean; is_custom?: boolean }[];
  failed: { id?: string | number; title?: string; error?: string }[];
  audit: { action: string; detail?: string; created_at?: string }[];
  metrics?: { events_7d: Record<string, number>; activated_users: number; activation_rate: number; completed_tasks: number; failed_tasks: number; contact_new: number };
  contact?: { id: string; email: string; topic: string; message: string; status: string; created_at?: string }[];
};

export function AdminView({ user, refresh }: { user: User; refresh: () => void }) {
  const isAdmin = user.role === "admin";
  const { data, err, setErr, loading, reload } = useLoad<AdminData>(isAdmin ? "/api/admin" : "/api/health");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [form, setForm] = useState({ email: "", credits: "100" });

  if (!isAdmin) {
    return (
      <div>
        <Title sub="Platform oversight for administrators.">Admin</Title>
        <Card className="max-w-2xl">
          <p className="text-sm leading-relaxed text-white/65">
            Admin only. An existing administrator or the database owner must grant the admin role.
          </p>
        </Card>
      </div>
    );
  }

  async function publish(slug: string, published: boolean) {
    await act(async () => {
      await post("/api/admin", { action: "publish", slug, published });
      setNote(published ? `Published ${slug}.` : `Unpublished ${slug}.`);
    }, { setErr, setBusy, reload, refresh });
  }
  async function grant() {
    await act(async () => {
      const d = await post<{ granted: number }>("/api/admin",
        { action: "grant", email: form.email.trim(), credits: Number(form.credits) });
      setNote(`Granted ${fmtNum(d.granted)} credits to ${form.email.trim()}.`);
    }, { setErr, setBusy, reload, refresh });
  }
  async function makeAdmin() {
    await act(async () => {
      await post("/api/admin", { action: "role", email: form.email.trim(), role: "admin" });
      setNote(`Role updated for ${form.email.trim()}.`);
    }, { setErr, setBusy, reload });
  }

  const stats = data && "users" in data
    ? [["Users", data.users], ["Tasks", data.tasks], ["Credits consumed", data.credits_consumed], ["Activated users", data.metrics?.activated_users ?? 0], ["Activation rate %", data.metrics?.activation_rate ?? 0], ["New contact messages", data.metrics?.contact_new ?? 0]] as const
    : [];

  return (
    <div>
      <Title sub="Platform oversight for administrators.">Admin</Title>
      <div className="mb-4 space-y-3"><ErrorNote msg={err} /><Note msg={note} /></div>
      {loading ? <Loading label="Loading admin" /> : data && "users" in data ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {stats.map(([label, value]) => (
              <Card key={label}>
                <p className="text-3xl font-semibold text-white">{fmtNum(value)}</p>
                <p className="mt-1 text-sm text-white/70">{label}</p>
              </Card>
            ))}
          </div>

          <Card>
            <h2 className="mb-3 font-semibold text-white">Product metrics, last 7 days</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {Object.entries(data.metrics?.events_7d || {}).map(([event, count]) => (
                <p key={event} className="flex justify-between border-b border-line py-2.5 text-sm text-white/70"><span>{event}</span><span className="font-medium text-white">{fmtNum(count)}</span></p>
              ))}
              {!Object.keys(data.metrics?.events_7d || {}).length && <p className="text-sm text-white/70">No events recorded yet.</p>}
            </div>
            <p className="mt-4 text-sm text-white/60">Activation means a registered user completed at least one task. Completed tasks: {fmtNum(data.metrics?.completed_tasks ?? 0)}. Failed tasks: {fmtNum(data.metrics?.failed_tasks ?? 0)}.</p>
          </Card>

          <Card>
            <h2 className="mb-3 font-semibold text-white">Contact messages</h2>
            {data.contact?.length ? data.contact.map((m) => (
              <div key={m.id} className="border-b border-line py-3 last:border-0">
                <p className="text-sm text-white">{m.email} <span className="text-white/60">· {m.topic} · {m.status} · {fmtDate(m.created_at)}</span></p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-white/70">{m.message}</p>
              </div>
            )) : <p className="text-sm text-white/70">No contact messages yet.</p>}
          </Card>

          <Card>
            <h2 className="mb-3 font-semibold text-white">Agents</h2>
            <div className="space-y-2">
              {(data.agents || []).map((g) => (
                <div key={g.slug} className="flex flex-wrap items-center gap-2 border-b border-line py-2.5 last:border-0">
                  <span className="min-w-0 flex-1 truncate text-sm text-white">{g.name}</span>
                  <Badge>{g.published ? "Published" : "Unpublished"}</Badge>
                  {g.is_custom && <Badge>Custom</Badge>}
                  <Btn variant="ghost" disabled={busy} onClick={() => publish(g.slug, !g.published)}>
                    {g.published ? "Unpublish" : "Publish"}
                  </Btn>
                </div>
              ))}
              {!data.agents?.length && <Empty>No agents found.</Empty>}
            </div>
          </Card>

          <Card>
            <h2 className="mb-4 font-semibold text-white">Grant credits or set role</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="User email">
                <Input type="email" value={form.email} placeholder="user@example.com"
                  onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </Field>
              <Field label="Credits">
                <Input type="number" value={form.credits} onChange={(e) => setForm({ ...form, credits: e.target.value })} />
              </Field>
            </div>
            <div className="mt-4 flex gap-2">
              <Btn disabled={busy || !form.email.trim()} onClick={grant}>Grant</Btn>
              <Btn variant="ghost" disabled={busy || !form.email.trim()} onClick={makeAdmin}>Make admin</Btn>
            </div>
          </Card>

          <Card>
            <h2 className="mb-3 font-semibold text-white">Failed tasks</h2>
            {data.failed?.length ? data.failed.map((t, i) => (
              <p key={t.id ?? i} className="border-b border-line py-2.5 text-sm text-white/70 last:border-0">
                <span className="text-white">{t.title || "Untitled task"}</span>
                {t.error ? <span className="text-rose-300"> · {t.error}</span> : null}
              </p>
            )) : <p className="text-sm text-white/70">None.</p>}
          </Card>

          <Card>
            <h2 className="mb-3 font-semibold text-white">Audit log</h2>
            {data.audit?.length ? data.audit.map((l, i) => (
              <p key={i} className="border-b border-line py-2.5 text-sm text-white/70 last:border-0">
                <span className="text-white">{l.action}</span>
                {l.detail ? ` ${l.detail}` : ""}
                <span className="ml-2 text-xs text-white/70">{fmtDate(l.created_at)}</span>
              </p>
            )) : <p className="text-sm text-white/70">Empty.</p>}
          </Card>
        </div>
      ) : null}
    </div>
  );
}

export function SettingsView({ user }: { user: User }) {
  const [health, setHealth] = useState<any>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    api("/api/health").then(setHealth).catch((ex: any) => setErr(ex?.message || "Status check failed"));
  }, []);
  const rows = (pairs: [string, string][]) => pairs.map(([k, v]) => (
    <div key={k} className="flex justify-between gap-4 border-b border-line py-2.5 text-sm last:border-0">
      <span className="text-white/70">{k}</span><span className="break-all text-right text-white">{v}</span>
    </div>
  ));
  return (
    <div>
      <Title sub="Your account and platform status.">Settings</Title>
      <div className="mb-4"><ErrorNote msg={err} /></div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-semibold text-white">Profile</h2>
          {rows([
            ["Name", user.name || "Not set"],
            ["Email", user.email],
            ["Role", user.role || "user"],
            ["Current plan", user.plan_id || "free_trial"],
            ["User ID", String(user.id)],
          ])}
        </Card>
        <Card>
          <h2 className="mb-4 font-semibold text-white">Platform status</h2>
          {rows([
            ["Status", health?.status || "Checking"],
            ["Database", health ? (health.db ? "Connected" : "Unknown") : "Checking"],
            ["AI provider", health?.ai_provider || "Checking"],
            ["Background tasks", health ? (health.inngest ? "On" : "Off") : "Checking"],
          ])}
        </Card>
      </div>
    </div>
  );
}
