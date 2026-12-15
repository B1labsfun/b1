"use client";
import React from "react";
import { fmtDate, type Usage } from "./api";
import { Card, Empty, Spinner, Title } from "./ui";

export default function UsageView({ usage }: { usage: Usage | null }) {
  if (!usage) return <><Title>Usage</Title><Spinner label="Loading usage" /></>;
  const stats = [
    { label: "Balance", value: usage.balance },
    { label: "Trial credits", value: usage.trial_credits },
    { label: "Total consumed", value: usage.total_consumed },
  ];
  return (
    <div>
      <Title sub="Credits power every task and chat reply.">Usage</Title>
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label}><p className="text-3xl font-semibold text-white">{s.value}</p>
          <p className="mt-1 text-sm text-white/70">{s.label}</p></Card>
        ))}
      </div>
      <h2 className="mb-3 mt-8 text-lg font-semibold text-white">Consumption by agent</h2>
      <Card>
        {usage.by_agent?.length ? usage.by_agent.map((r) => (
          <div key={r.agent_slug} className="flex items-center justify-between border-b border-line py-3 text-sm last:border-0">
            <span className="text-white/80">{r.agent_slug}</span>
            <span className="text-white/70">{r.tasks} tasks · {r.credits} credits</span>
          </div>
        )) : <Empty>No consumption yet.</Empty>}
      </Card>
      <h2 className="mb-3 mt-8 text-lg font-semibold text-white">Ledger</h2>
      <Card>
        {usage.ledger?.length ? usage.ledger.map((r, i) => (
          <div key={i} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-3 text-sm last:border-0">
            <span className="capitalize text-white/80">{r.kind}{r.note ? <span className="ml-2 normal-case text-white/70">{r.note}</span> : null}</span>
            <span className="text-white/70">{r.credits} credits · {fmtDate(r.created_at)}</span>
          </div>
        )) : <Empty>No ledger entries yet.</Empty>}
      </Card>
    </div>
  );
}
