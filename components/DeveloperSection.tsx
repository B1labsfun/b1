"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, Check, Copy, KeyRound, ShieldCheck, Terminal } from "lucide-react";
import GithubIcon from "./GithubIcon";
import Reveal from "./Reveal";
import { developer, site, trustPoints } from "@/lib/content";

type Tab = {
  id: string;
  label: string;
  method: string;
  endpoint: string;
  title: string;
  body: string;
  code: string;
  response: string[];
};

const tabs: Tab[] = [
  {
    id: "quickstart",
    label: "Quick start",
    method: "SDK",
    endpoint: "/sdk/b1.js",
    title: "One import. Your product can delegate.",
    body: "Load the SDK, pass your key once, then call the same agents and compute that run inside B1. Credits and approvals stay tied to your account.",
    code: [
      'import { B1 } from "https://b1labsfun.my.id/sdk/b1.js"',
      "",
      "const b1 = new B1(process.env.B1_API_KEY)",
      "",
      'const routed = await b1.route("Map the market for us")',
      "const balance = await b1.balance()",
    ].join("\n"),
    response: ['{', '  "agent_slug": "business-agent",', '  "confidence": 0.72,', '  "needs_clarification": false', "}"],
  },
  {
    id: "agents",
    label: "Agents",
    method: "GET",
    endpoint: "/api/v1/agents",
    title: "See every specialist before you call one.",
    body: "The agents call returns the live registry with each slug, name, description and tool list, so your interface can stay in sync with B1.",
    code: ["const { agents } = await b1.agents()", "", "for (const agent of agents) {", "  console.log(agent.slug, agent.tools)", "}"].join("\n"),
    response: ['{', '  "agents": [', '    { "slug": "research-agent",', '      "name": "B1 Research Agent" }', "  ]", "}"],
  },
  {
    id: "route",
    label: "Route",
    method: "POST",
    endpoint: "/api/v1/route",
    title: "Send the task. B1 picks the specialist.",
    body: "Routing reads the request and returns the agent slug, the reason for the choice, a confidence score and the tools that task will need.",
    code: ['const routed = await b1.route(', '  "Review my API handler for edge cases"', ")", "", "console.log(routed.agent_slug)", "console.log(routed.reason)"].join("\n"),
    response: ['{', '  "agent_slug": "developer-agent",', '  "confidence": 0.84,', '  "required_tools": ["web_search"]', "}"],
  },
  {
    id: "compute",
    label: "Compute",
    method: "POST",
    endpoint: "/api/v1/compute",
    title: "Run inference without running infrastructure.",
    body: "Compute accepts inference, embedding, batch summarize and benchmark jobs. Each job is stored on your account and settled in visible credits.",
    code: ["const { job } = await b1.compute(", '  "inference",', '  "Explain agent payments in one paragraph"', ")", "", "console.log(job.status, job.credits_used)"].join("\n"),
    response: ['{', '  "job": {', '    "kind": "inference",', '    "status": "completed"', "  }", "}"],
  },
  {
    id: "balance",
    label: "Balance",
    method: "GET",
    endpoint: "/api/v1/balance",
    title: "Know the cost before you scale.",
    body: "Balance returns your available credits and total consumed credits from the same ledger the app uses. No separate billing surprise.",
    code: ["const { bal, consumed } = await b1.balance()", "", "if (bal < 10) {", '  console.log("Top up before the next run")', "}"].join("\n"),
    response: ['{', '  "bal": 100,', '  "consumed": 0', "}"],
  },
];

const steps = [
  { n: "01", title: "Create your account", body: "Launch the app and start with 100 trial credits. No card required." },
  { n: "02", title: "Generate a key", body: "Open Developers in the app, name the key and copy it once. B1 stores only a hash." },
  { n: "03", title: "Ship the call", body: "Import the SDK or call the endpoints with your key in the header. Revoke anytime." },
];

function CodeLines({ code }: { code: string }) {
  return (
    <>
      {code.split("\n").map((line, i) => {
        const parts = line.split(/("[^"]*")/g);
        return (
          <span key={i} className="block">
            <span className="mr-5 inline-block w-5 select-none text-right text-white/25">{i + 1}</span>
            {parts.map((part, j) =>
              part.startsWith('"') ? (
                <span key={j} className="text-[#a7f3d0]">{part}</span>
              ) : (
                <span key={j}>
                  {part.split(/\b(import|from|const|await|new|for|of|if)\b/g).map((word, k) =>
                    ["import", "from", "const", "await", "new", "for", "of", "if"].includes(word) ? (
                      <span key={k} className="text-[#8fb0ff]">{word}</span>
                    ) : (
                      <span key={k}>{word}</span>
                    )
                  )}
                </span>
              )
            )}
            {line === "" ? " " : ""}
          </span>
        );
      })}
    </>
  );
}

export default function DeveloperSection() {
  const [active, setActive] = useState(tabs[0]);
  const [copied, setCopied] = useState("");

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      setCopied("");
    }
  }

  return (
    <section id="developer" className="blueprint-section relative scroll-mt-24 overflow-hidden border-y border-line">
      <div className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-28">
        <div className="grid gap-14 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16">
          <Reveal>
            <div className="lg:sticky lg:top-28">
              <p className="flex items-center gap-3 text-xs uppercase tracking-[0.25em] text-[#8fb0ff]">
                <Terminal size={16} /> Developers
              </p>
              <h2 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">{developer.title}</h2>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-white/65">{developer.body}</p>

              <div className="mt-9 space-y-0">
                {steps.map((step) => (
                  <div key={step.n} className="group flex gap-5 border-t border-white/10 py-5 last:border-b">
                    <span className="font-mono2 text-sm text-[#8fb0ff]">{step.n}</span>
                    <div>
                      <h3 className="font-semibold text-white">{step.title}</h3>
                      <p className="mt-1 max-w-sm leading-relaxed text-white/60">{step.body}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <Link href={site.appUrl} className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 font-semibold text-white transition hover:bg-[#4d76ff]">
                  <KeyRound size={18} /> Get an API key
                </Link>
                <a href={site.githubUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-medium text-white/80 transition hover:text-white">
                  <GithubIcon size={18} /> Read the source <ArrowUpRight size={16} />
                </a>
              </div>

              <p className="mt-8 flex max-w-md gap-3 text-sm leading-relaxed text-white/55">
                <ShieldCheck size={18} className="mt-0.5 shrink-0 text-[#8fb0ff]" />
                Keys belong to your account, are stored hashed, and can be revoked and replaced from the app at any time.
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="relative">
              <div aria-hidden className="absolute -right-6 -top-6 hidden h-full w-full border border-[#8fb0ff]/15 lg:block" />
              <div className="relative overflow-hidden rounded-2xl border border-white/12 bg-[#070a10]/95 shadow-[0_40px_120px_rgba(0,0,0,0.55)]">
                <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-4 py-3 sm:px-5">
                  <span className="mr-2 flex gap-1.5" aria-hidden>
                    <i className="h-2.5 w-2.5 rounded-full bg-white/20" />
                    <i className="h-2.5 w-2.5 rounded-full bg-white/20" />
                    <i className="h-2.5 w-2.5 rounded-full bg-[#2f5bff]" />
                  </span>
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActive(tab)}
                      aria-pressed={active.id === tab.id}
                      className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${active.id === tab.id ? "bg-accent text-white" : "text-white/60 hover:bg-white/5 hover:text-white"}`}
                    >
                      {tab.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => copy(active.code, "code")}
                    className="ml-auto inline-flex items-center gap-2 rounded-full border border-white/12 px-3.5 py-1.5 text-sm text-white/75 transition hover:border-[#8fb0ff]/60 hover:text-white"
                  >
                    {copied === "code" ? <Check size={15} className="text-emerald-300" /> : <Copy size={15} />}
                    {copied === "code" ? "Copied" : "Copy"}
                  </button>
                </div>

                <div key={active.id}>
                  <div className="flex flex-wrap items-center gap-3 px-5 pt-6 sm:px-7">
                    <span className="rounded-md bg-emerald-400/10 px-2.5 py-1 font-mono2 text-xs font-semibold tracking-wider text-emerald-300">{active.method}</span>
                    <code className="font-mono2 text-sm text-white/85">{active.endpoint}</code>
                    <button type="button" onClick={() => copy(`https://b1labsfun.my.id${active.endpoint}`, "endpoint")} className="text-white/45 transition hover:text-white" aria-label="Copy endpoint">
                      {copied === "endpoint" ? <Check size={15} className="text-emerald-300" /> : <Copy size={15} />}
                    </button>
                  </div>
                  <h3 className="px-5 pt-4 text-2xl font-semibold tracking-tight sm:px-7">{active.title}</h3>
                  <p className="max-w-xl px-5 pt-2 leading-relaxed text-white/60 sm:px-7">{active.body}</p>

                  <pre className="font-mono2 mt-6 overflow-x-auto bg-black/45 px-5 py-6 text-[13px] leading-6 text-white/85 sm:px-7 sm:text-sm">
                    <CodeLines code={active.code} />
                  </pre>

                  <div className="grid gap-px bg-white/10 sm:grid-cols-[1fr_auto]">
                    <div className="bg-[#070a10] px-5 py-5 sm:px-7">
                      <p className="font-mono2 text-[11px] uppercase tracking-[0.18em] text-white/45">Response shape</p>
                      <pre className="font-mono2 mt-3 overflow-x-auto text-[13px] leading-6 text-white/70">{active.response.join("\n")}</pre>
                    </div>
                    <div className="flex flex-col justify-center gap-2 bg-[#070a10] px-5 py-5 sm:px-7">
                      <p className="font-mono2 text-[11px] uppercase tracking-[0.18em] text-white/45">Auth header</p>
                      <code className="font-mono2 text-sm text-[#a7f3d0]">x-api-key: b1_...</code>
                      <p className="text-sm text-white/55">60 requests per minute per IP.</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid overflow-hidden rounded-2xl border border-white/10 sm:grid-cols-2">
                {tabs.slice(1).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActive(tab)}
                    className={`flex items-center gap-3 px-5 py-4 text-left transition ${active.id === tab.id ? "bg-accent/15" : "bg-white/[0.02] hover:bg-white/[0.05]"}`}
                  >
                    <span className="font-mono2 w-12 shrink-0 text-xs font-semibold text-emerald-300">{tab.method}</span>
                    <span className="min-w-0">
                      <span className="block truncate font-mono2 text-sm text-white/90">{tab.endpoint}</span>
                      <span className="block text-sm text-white/55">{tab.label}</span>
                    </span>
                    <ArrowRight size={16} className="ml-auto shrink-0 text-white/40" />
                  </button>
                ))}
              </div>
            </div>
          </Reveal>
        </div>

        <div className="mt-16 grid gap-x-10 gap-y-6 border-t border-white/10 pt-10 sm:grid-cols-2 lg:grid-cols-4">
          {trustPoints.map((point) => (
            <div key={point.title}>
              <h3 className="font-semibold text-white">{point.title}</h3>
              <p className="mt-1.5 leading-relaxed text-white/55">{point.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
