"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, Copy, Download, KeyRound, ShieldCheck, Terminal } from "lucide-react";
import GithubIcon from "@/components/GithubIcon";
import { site } from "@/lib/content";

const examples = [
  { id:"agents", label:"Agents", method:"GET", endpoint:"/api/v1/agents", title:"See every specialist", body:"Returns the live registry with each agent slug, name, description and tools.", code:`const { agents } = await b1.agents()\n\nfor (const agent of agents) {\n  console.log(agent.slug, agent.tools)\n}` },
  { id:"route", label:"Route", method:"POST", endpoint:"/api/v1/route", title:"Send the task, B1 picks the specialist", body:"Routing returns the agent slug, reason, confidence and tools the task will need.", code:`const routed = await b1.route(\n  "Review my API handler for edge cases"\n)\n\nconsole.log(routed.agent_slug)\nconsole.log(routed.reason)` },
  { id:"compute", label:"Compute", method:"POST", endpoint:"/api/v1/compute", title:"Run inference without infrastructure", body:"Inference, embedding, batch summarize and benchmark jobs, settled in visible credits.", code:`const { job } = await b1.compute(\n  "inference",\n  "Explain agent payments in one paragraph"\n)\n\nconsole.log(job.status, job.credits_used)` },
  { id:"balance", label:"Balance", method:"GET", endpoint:"/api/v1/balance", title:"Know the cost before you scale", body:"Available and consumed credits from the same ledger the app uses.", code:`const { bal, consumed } = await b1.balance()\n\nconsole.log("Available", bal)\nconsole.log("Consumed", consumed)` },
];
const install = `import { B1 } from "https://b1labsfun.my.id/sdk/b1.js"\n\nconst b1 = new B1(process.env.B1_API_KEY)`;

function Code({code}:{code:string}){return <pre className="font-mono2 overflow-x-auto bg-black/50 px-5 py-6 text-[13px] leading-7 text-white/90 sm:px-7 sm:text-sm">{code.split("\n").map((l,i)=><span key={i} className="block"><span className="mr-5 inline-block w-5 select-none text-right text-white/25">{i+1}</span>{l||" "}</span>)}</pre>}

export default function SdkPage(){
  const [active,setActive]=useState(examples[0]); const [copied,setCopied]=useState("");
  async function copy(t:string,k:string){try{await navigator.clipboard.writeText(t);setCopied(k);setTimeout(()=>setCopied(""),1800)}catch{}}
  const CopyBtn=({t,k,label="Copy"}:{t:string,k:string,label?:string})=><button onClick={()=>copy(t,k)} className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-white/80 hover:border-[#8fb0ff]/60 hover:text-white">{copied===k?<Check size={15} className="text-emerald-300"/>:<Copy size={15}/>}{copied===k?"Copied":label}</button>;
  return <main className="blueprint-section min-h-screen text-white">
    <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-6 lg:px-8">
      <Link href="/" className="flex items-center gap-3"><Image src={site.logo} alt="B1" width={84} height={42} className="h-10 w-auto object-contain"/><span className="hidden text-sm text-white/60 sm:block">{site.tagline}</span></Link>
      <nav className="flex items-center gap-3"><a href={site.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-white/75 hover:text-white"><GithubIcon size={18}/> GitHub</a><Link href="/app" className="rounded-full bg-accent px-5 py-2.5 font-semibold hover:bg-[#4d76ff]">Launch App</Link></nav>
    </header>
    <section className="mx-auto max-w-7xl px-5 pb-24 pt-14 lg:px-8 lg:pt-20">
      <p className="flex items-center gap-3 text-xs uppercase tracking-[0.25em] text-[#8fb0ff]"><Terminal size={16}/> B1 SDK</p>
      <div className="mt-6 grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div>
          <h1 className="text-5xl font-semibold tracking-tight sm:text-6xl">Your product, with agents inside.</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/65">A small JavaScript SDK for the B1 platform. List specialist agents, route a task to the right one, run compute and check your credit balance from your own product.</p>
          <div className="mt-9 flex flex-wrap gap-4">
            <a href="/sdk/b1.js" download="b1.js" className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 font-semibold hover:bg-[#4d76ff]"><Download size={18}/> Download b1.js</a>
            <Link href="/app" className="inline-flex items-center gap-2 rounded-full border border-white/15 px-6 py-3.5 font-semibold hover:border-[#8fb0ff]/60"><KeyRound size={18}/> Get an API key</Link>
          </div>
          <div className="mt-12 space-y-0">
            {[["01","Create your account","Launch the app and start with trial credits."],["02","Generate a key","Open Developers in the app. B1 stores only a hash."],["03","Ship the call","Import the SDK and keep the key on your server."]].map(([n,t,b])=><div key={n} className="flex gap-5 border-t border-white/10 py-5 last:border-b"><span className="font-mono2 text-sm text-[#8fb0ff]">{n}</span><div><h2 className="font-semibold">{t}</h2><p className="mt-1 text-white/60">{b}</p></div></div>)}
          </div>
          <p className="mt-8 flex gap-3 text-sm leading-relaxed text-white/55"><ShieldCheck size={18} className="mt-0.5 shrink-0 text-[#8fb0ff]"/> Keep your API key server side. Keys can be revoked and replaced from the app at any time.</p>
        </div>
        <div className="space-y-6">
          <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#070a10]/95 shadow-[0_40px_120px_rgba(0,0,0,0.55)]">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4"><span className="font-mono2 text-sm text-white/70">quick start</span><CopyBtn t={install} k="install"/></div>
            <Code code={install}/>
          </div>
          <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#070a10]/95 shadow-[0_40px_120px_rgba(0,0,0,0.55)]">
            <div className="flex flex-wrap gap-2 border-b border-white/10 px-4 py-3">{examples.map(e=><button key={e.id} onClick={()=>setActive(e)} className={`rounded-full px-4 py-1.5 text-sm font-medium ${active.id===e.id?"bg-accent text-white":"text-white/60 hover:bg-white/5 hover:text-white"}`}>{e.label}</button>)}<span className="ml-auto"><CopyBtn t={active.code} k="code"/></span></div>
            <div className="px-5 pt-6 sm:px-7"><span className="rounded-md bg-emerald-400/10 px-2.5 py-1 font-mono2 text-xs font-semibold text-emerald-300">{active.method}</span> <code className="font-mono2 text-sm text-white/85">{active.endpoint}</code>
            <h2 className="pt-4 text-2xl font-semibold tracking-tight">{active.title}</h2><p className="max-w-xl pt-2 leading-relaxed text-white/60">{active.body}</p></div>
            <div className="mt-6"><Code code={active.code}/></div>
          </div>
          <Link href="/#developer" className="inline-flex items-center gap-2 font-medium text-white/80 hover:text-white">Back to Developers <ArrowRight size={16}/></Link>
        </div>
      </div>
    </section>
  </main>;
}
