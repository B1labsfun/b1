import Link from "next/link";
import { ArrowRight, ArrowDown } from "lucide-react";
import { site } from "@/lib/content";
import HeroOrb from "./HeroOrb";
const strip=[["01","METAL","B1IQ shared compute","#metal"],["02","AGENTS","B1 Labs, live now","#agents"],["03","RAILS","B1OS and B1 Pay","#rails"]];
const examples=[
 {label:"Research a market",agent:"research-agent",prompt:"Research the strongest opportunities in autonomous AI agents and cite your sources"},
 {label:"Draft a launch post",agent:"writing-agent",prompt:"Draft a launch post for my new product"},
 {label:"Review my code",agent:"developer-agent",prompt:"Review my API handler for bugs and edge cases"},
];
export default function Hero(){return <section className="premium-bg relative overflow-hidden border-b border-line pt-16">
<div className="grid-lines pointer-events-none absolute inset-0" aria-hidden />
<div className="relative mx-auto max-w-[1240px] px-5 pb-14 pt-16 lg:px-8 lg:pt-24">
<p className="font-mono2 text-xs uppercase tracking-[0.3em] text-[#8fb0ff]">B1 · The Autonomous Intelligence Platform</p>
<div className="mt-8 grid items-center gap-14 lg:grid-cols-[1.25fr_.75fr]"><div>
<h1 className="font-display text-[clamp(2.8rem,6vw,5.4rem)] font-bold leading-[0.98]">
<span className="hero-line block">Delegate real work</span>
<span className="hero-line outline-text block" style={{animationDelay:".15s"}}>to specialist agents</span>
<span className="hero-line block text-[#2f5bff]" style={{animationDelay:".3s"}}>you control.</span></h1>
<p className="mt-8 max-w-xl text-lg leading-relaxed text-white/70">For builders and teams who need research, writing, code, data and workflows done. Describe the outcome, review the credit estimate, then run it and keep the result in your workspace.</p>
<div className="mt-9 flex flex-wrap items-center gap-3">
<Link href={site.appUrl} className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 font-semibold text-black transition hover:bg-[#8fb0ff]">Launch App <ArrowRight size={18} aria-hidden /></Link>
<a href="#agents" className="inline-flex items-center gap-2 rounded-full border border-white/25 px-7 py-3.5 font-semibold text-white transition hover:border-[#8fb0ff] hover:text-[#8fb0ff]">See the agents</a></div>
<div className="mt-8"><p className="text-sm font-medium text-white/80">Start with a real task</p>
<div className="mt-3 flex flex-wrap gap-2">{examples.map(example=><Link key={example.label} href={`${site.appUrl}?agent=${example.agent}&prompt=${encodeURIComponent(example.prompt)}`} className="rounded-full border border-line bg-white/[0.03] px-4 py-2 text-sm text-white/75 transition hover:border-[#8fb0ff] hover:text-white">{example.label}</Link>)}</div></div>
<p className="font-mono2 mt-7 text-xs uppercase tracking-[0.2em] text-white/60">8 agents live · 100 trial credits · No card required</p>
</div><HeroOrb /></div>
<div className="mt-16 grid border-y border-line sm:grid-cols-3">
{strip.map(([n,w,d,href])=><a key={w} href={href} className="group border-line px-2 py-7 transition hover:bg-white/[0.03] sm:border-l sm:px-7 sm:first:border-l-0">
<p className="font-mono2 text-xs text-[#8fb0ff]">{n}</p><p className="font-display mt-2 text-3xl font-bold tracking-wide group-hover:text-[#8fb0ff]">{w}</p><p className="mt-1 text-sm text-white/60">{d}</p></a>)}
</div><p className="mt-8 flex items-center gap-2 text-sm text-white/50">Scroll <ArrowDown size={15} aria-hidden /></p></div>
<div className="marquee relative border-t border-line py-5" aria-hidden>
{[0,1].map(i=><div key={i} className="marquee-track font-display text-2xl font-bold uppercase tracking-wide text-white/25">
{["We Build.","We Create.","We Expand.","We Connect.","Metal","Agents","Rails","Yours"].map(w=><span key={w}>{w}</span>)}
</div>)}</div></section>}
