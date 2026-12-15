import Link from "next/link";
import { ArrowRight, BarChart3, Briefcase, Check, ChevronDown, Code2, Coins, Link2, PenLine, Search, Send, ShieldCheck, Sparkles, Workflow, Zap } from "lucide-react";
import Reveal from "./Reveal";
import { faqs, featuredAgents, pricing, roadmap, site } from "@/lib/content";

const agentIcons: Record<string, typeof Search> = { "research-agent": Search, "writing-agent": PenLine, "developer-agent": Code2, "data-agent": BarChart3, "productivity-agent": Zap, "business-agent": Briefcase, "onchain-agent": Link2, "workflow-agent": Workflow };
const appPrompt = (agent: string, prompt: string) => `${site.appUrl}?agent=${agent}&prompt=${encodeURIComponent(prompt)}`;

function Heading({ kicker, title, body }: { kicker: string; title: string; body?: string }) {
  return (
    <Reveal>
      <p className="text-xs uppercase tracking-[0.25em] text-[#8fb0ff]">{kicker}</p>
      <h2 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h2>
      {body && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/65">{body}</p>}
    </Reveal>
  );
}

export function AskB1({ large = false }: { large?: boolean }) {
  return (
    <form action={site.appUrl} method="get" className={`flex items-center gap-2 rounded-xl border border-line bg-panel p-2 ${large ? "mx-auto max-w-2xl" : "mt-8 max-w-xl"}`}>
      <Sparkles size={18} className="ml-3 shrink-0 text-[#8fb0ff]" aria-hidden />
      <label htmlFor={large ? "ask-b1-final" : "ask-b1-hero"} className="sr-only">Describe your task</label>
      <input id={large ? "ask-b1-final" : "ask-b1-hero"} name="prompt" placeholder="Describe a task to research, write, code or analyze" className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/60 sm:text-base" />
      <button type="submit" className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white hover:brightness-125">Start task <Send size={15} aria-hidden /></button>
    </form>
  );
}

export function Agents() {
  const spans = ["xl:col-span-2", "", "", "", "", "xl:col-span-2", "xl:col-span-2", "xl:col-span-2"];
  const offsets = ["", "xl:translate-y-10", "xl:translate-y-4", "xl:-translate-y-2", "xl:translate-y-8", "xl:translate-y-2", "", "xl:translate-y-6"];
  return (
    <section id="agents" className="blueprint-section relative overflow-hidden border-y border-line">
      <svg className="topology-map" viewBox="0 0 1240 920" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <path d="M70 120 H420 L560 250 H1180 M120 850 V520 L360 390 H760 L920 540 H1180 M620 80 V300 L760 430 V850" />
        <circle cx="70" cy="120" r="5" /><circle cx="560" cy="250" r="5" /><circle cx="360" cy="390" r="5" /><circle cx="920" cy="540" r="5" /><circle cx="620" cy="80" r="5" />
      </svg>
      <div className="relative mx-auto max-w-[1240px] scroll-mt-24 px-5 py-20 lg:px-8 lg:py-28">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <Heading kicker="Neural topology · Live" title="One machine. Eight specialist nodes." body="Pick a node, edit its example, review the credit estimate in the app, then run it. Agent Studio is there when you want to build your own." />
          <div className="blueprint-readout" aria-hidden><span>SYS / B1 LABS</span><strong>08 NODES ONLINE</strong><span>ROUTE · ESTIMATE · RUN</span></div>
        </div>
        <div className="mt-14 grid gap-5 pb-10 sm:grid-cols-2 xl:grid-cols-4">
          {featuredAgents.map((a, i) => {
            const Icon = agentIcons[a.slug] || Sparkles;
            return (
              <Reveal key={a.slug} delay={(i % 4) * 0.07} className={`h-full ${spans[i]} ${offsets[i]}`}>
                <article className="agent-node group flex h-full min-h-[340px] flex-col p-6 sm:p-7">
                  <span className="node-port" aria-hidden />
                  <div className="relative flex items-start justify-between gap-3">
                    <span className="node-icon"><Icon size={21} aria-hidden /></span>
                    <span className="font-mono2 text-[11px] tracking-[0.18em] text-white/45">NODE {String(i + 1).padStart(2, "0")} / 08</span>
                    <span className="node-live"><i aria-hidden />Live</span>
                  </div>
                  <h3 className="relative mt-7 text-2xl font-semibold">{a.name}</h3>
                  <p className="relative mt-1 font-mono2 text-xs uppercase tracking-[0.16em] text-[#8fb0ff]">{a.title}</p>
                  <p className="relative mt-4 max-w-md text-sm leading-relaxed text-white/62">{a.body}</p>
                  <div className={`relative mt-6 grid gap-4 text-sm ${spans[i] ? "sm:grid-cols-2" : ""}`}>
                    <p className="io-block"><span>IN · You ask</span>{a.prompt}</p>
                    <p className="io-block io-out"><span>OUT · You get</span>{a.output}</p>
                  </div>
                  <div className="relative mt-auto flex flex-wrap items-center justify-between gap-4 pt-7">
                    <span className="inline-flex items-center gap-1.5 font-mono2 text-xs text-white/70"><Coins size={15} className="text-[#8fb0ff]" aria-hidden /> FROM {a.credits} CREDITS</span>
                    <Link href={appPrompt(a.slug, a.prompt)} className="try-node" aria-label={`Try ${a.name} agent`}>Run node <ArrowRight size={16} aria-hidden /></Link>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
        <figure className="dashboard-blueprint relative mt-8 overflow-hidden">
          <img src="/assets/app-dashboard.png" alt="B1 app dashboard with agents, credits and task history" className="w-full" loading="lazy" />
          <figcaption className="flex flex-wrap justify-between gap-3 px-5 py-4 text-sm text-white/70"><span>The real B1 app today. Agents, credits and task history in one workspace.</span><span className="font-mono2 text-xs tracking-[0.16em] text-[#8fb0ff]">CONTROL SURFACE / LIVE</span></figcaption>
        </figure>
      </div>
    </section>
  );
}

export function Pricing() {
  return (
    <section id="pricing" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 py-20 lg:px-8">
      <Heading kicker="Pricing" title="Credits that match the work" body="Start with 100 trial credits today. That covers about 12 short Research tasks or 20 short Writing tasks. Builder and Pro checkout opens when plan payments go live." />
      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        {pricing.map((plan) => (
          <article key={plan.name} className={`flex h-full flex-col rounded-xl border bg-panel p-7 ${plan.featured ? "border-accent/60" : "border-line"}`}>
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-xl font-semibold">{plan.name}</h3>
              {plan.featured && <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-white">Popular</span>}
            </div>
            <p className="mt-5 text-5xl font-bold">{plan.price}</p>
            <p className="mt-2 font-medium text-[#8fb0ff]">{plan.credits}</p>
            <p className="mt-4 leading-relaxed text-white/60">{plan.body}</p>
            <ul className="mt-6 space-y-3 text-sm text-white/75">
              {plan.points.map((point) => <li key={point} className="flex gap-2.5"><Check size={17} className="mt-0.5 shrink-0 text-emerald-300" aria-hidden />{point}</li>)}
            </ul>
            <div className="mt-auto pt-8">
              {plan.name === "Trial" ? (
                <Link href={site.appUrl} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 font-semibold text-black transition hover:bg-[#8fb0ff]">Launch App <ArrowRight size={17} aria-hidden /></Link>
              ) : (
                <span className="inline-flex w-full items-center justify-center rounded-full border border-line px-6 py-3.5 font-medium text-white/70">Checkout opens soon</span>
              )}
            </div>
          </article>
        ))}
      </div>
      <div className="mt-6 grid gap-5 md:grid-cols-3">
        {[["What a task costs", "Short Writing and Productivity tasks cost 5 credits. Most specialist tasks cost 6 credits. Short Research tasks cost 8 credits. Longer inputs can cost more."], ["Before you run", "The app shows the routed agent and credit estimate before you confirm. Your balance and ledger stay visible after every run."], ["When credits run out", "New tasks wait until more credits are added. Trial is live today. Builder and Pro open when plan checkout is live."]].map(([title, body]) => (
          <article key={title} className="rounded-xl border border-line bg-panel p-6">
            <Coins size={20} className="text-[#8fb0ff]" aria-hidden />
            <h3 className="mt-4 font-semibold">{title}</h3>
            <p className="mt-2 leading-relaxed text-white/60">{body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Trust() {
  const live = ["Eight specialist agents and AI Chat", "Agent Studio, workflows and documents", "Credits, usage ledger and approvals", "API keys, SDK and B1 Pay receipt checks"];
  const building = ["Plan checkout for Builder and Pro", "Richer agent handoffs", "Stronger document understanding", "Official community channels"];
  const controls = [
    ["Your keys", "API keys belong to your account, are stored hashed, and can be revoked and replaced in the app."],
    ["Your documents", "Documents stay private to your account and can be deleted in the app."],
    ["Your approval", "Workflows and sensitive actions pause for human approval where judgment matters."],
    ["Your ledger", "Every credit grant, reservation and settlement is recorded in your usage history."],
  ];
  return (
    <section id="trust" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 py-20 lg:px-8">
      <Heading kicker="Trust" title="Live today. Honest about what is next." body="No invented partners, testimonials or token claims. What is live is labeled live. What is still being built is labeled building." />
      <div className="mt-10 grid gap-5 lg:grid-cols-2">
        <article className="rounded-xl border border-line bg-panel p-7">
          <p className="inline-flex rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-200">Live</p>
          <ul className="mt-6 space-y-4">{live.map((item) => <li key={item} className="flex gap-3 text-white/75"><Check size={18} className="mt-0.5 shrink-0 text-emerald-300" aria-hidden />{item}</li>)}</ul>
        </article>
        <article className="rounded-xl border border-line bg-panel p-7">
          <p className="inline-flex rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1 text-xs font-medium text-amber-100">Building</p>
          <ul className="mt-6 space-y-4">{building.map((item) => <li key={item} className="flex gap-3 text-white/75"><Sparkles size={18} className="mt-0.5 shrink-0 text-amber-200" aria-hidden />{item}</li>)}</ul>
        </article>
      </div>
      <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {controls.map(([title, body]) => (
          <article key={title} className="rounded-xl border border-line bg-panel p-6">
            <ShieldCheck size={22} className="text-[#8fb0ff]" aria-hidden />
            <h3 className="mt-4 font-semibold">{title}</h3>
            <p className="mt-2 leading-relaxed text-white/60">{body}</p>
          </article>
        ))}
      </div>
      <p className="mt-6 text-sm leading-relaxed text-white/60">Read the <Link href="/privacy" className="text-[#8fb0ff] hover:underline">privacy policy</Link>, <Link href="/terms" className="text-[#8fb0ff] hover:underline">terms</Link> and <Link href="/token-notice" className="text-[#8fb0ff] hover:underline">token notice</Link>. The B1 token has not launched and there is no contract address.</p>
    </section>
  );
}

export function Roadmap() {
  return (
    <section id="roadmap" className="border-y border-line">
      <div className="mx-auto max-w-[1240px] scroll-mt-24 px-5 py-20 lg:px-8">
        <Heading kicker="Roadmap" title="Built in the open, shipped in order" body="What is live today, what is being built next and what comes later." />
        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          {roadmap.map((item) => (
            <article key={item.phase} className="h-full rounded-xl border border-line bg-panel p-7">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium uppercase tracking-[0.2em] text-white/60">{item.phase}</p>
                <span className={`rounded-full border px-3 py-1 text-xs font-medium ${item.status === "Live" ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200" : item.status === "Building" ? "border-amber-300/30 bg-amber-300/10 text-amber-100" : "border-line text-white/70"}`}>{item.status}</span>
              </div>
              <h3 className="mt-6 text-2xl font-semibold">{item.title}</h3>
              <p className="mt-3 leading-relaxed text-white/60">{item.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section id="faq" className="mx-auto max-w-4xl scroll-mt-24 px-5 py-20 lg:px-8">
      <Heading kicker="FAQ" title="Questions, answered straight" />
      <div className="mt-10 divide-y divide-line rounded-xl border border-line bg-panel px-6 sm:px-8">
        {faqs.map((faq) => (
          <details key={faq.q} className="group py-2">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-medium">{faq.q}<ChevronDown size={20} className="shrink-0 text-[#8fb0ff] transition group-open:rotate-180" aria-hidden /></summary>
            <p className="pb-5 leading-relaxed text-white/70">{faq.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="mx-auto max-w-7xl px-5 pb-20 lg:px-8 lg:pb-28">
      <Reveal>
        <div className="overflow-hidden rounded-xl border border-accent/30 bg-panel px-6 py-16 text-center sm:px-12">
          <h2 className="mx-auto max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">Delegate your first task today</h2>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-white/65">Start with 100 trial credits. Pick a task, review the estimate, and see what your agent hands back.</p>
          <div className="mt-9"><AskB1 large /></div>
          <Link href={site.appUrl} className="mt-6 inline-flex items-center gap-2 font-medium text-[#8fb0ff] hover:underline">
            Launch App <ArrowRight size={17} />
          </Link>
        </div>
      </Reveal>
    </section>
  );
}
