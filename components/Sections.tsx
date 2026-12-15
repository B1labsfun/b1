import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Bot, Coins, Cpu, KeyRound, Landmark, ShieldCheck, Workflow } from "lucide-react";
import GithubIcon from "./GithubIcon";
import Reveal from "./Reveal";
import { developer, ecosystem, products, site, stages, token, trustPoints } from "@/lib/content";

const ecoIcons = [Cpu, Bot, Workflow];

export function Stages() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-28">
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stages.map((stage, i) => (
          <Reveal key={stage.id} delay={i * 0.08}>
            <article className="group overflow-hidden rounded-xl border border-line bg-panel">
              <div className="relative h-52 overflow-hidden">
                <Image src={stage.image} alt={stage.word} fill sizes="(min-width:1280px) 25vw, (min-width:640px) 50vw, 100vw" className="object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-ink/40" />
                <p className="absolute bottom-4 left-5 text-3xl font-semibold tracking-[0.18em]">{stage.word}</p>
              </div>
              <div className="p-6">
                <h3 className="text-lg font-medium">{stage.title}</h3>
                <p className="mt-2 leading-relaxed text-white/60">{stage.body}</p>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function Ecosystem() {
  return (
    <section className="border-y border-line bg-white/[0.015]">
      <div className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-28">
        <Reveal>
          <p className="text-xs uppercase tracking-[0.25em] text-[#8fb0ff]">Ecosystem</p>
          <h2 className="mt-4 max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">Metal. Agents. Rails.</h2>
        </Reveal>
        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {ecosystem.map((item, i) => {
            const Icon = ecoIcons[i];
            return (
              <Reveal key={item.id} delay={i * 0.08}>
                <article id={item.id === "agents" ? "labs" : item.id} className="h-full scroll-mt-24 rounded-xl border border-line bg-panel p-8">
                  <Icon size={28} className="text-[#8fb0ff]" />
                  <p className="mt-6 text-xs uppercase tracking-[0.25em] text-white/70">{item.kicker}</p>
                  <h3 className="mt-2 text-2xl font-semibold">{item.name}</h3>
                  <p className="mt-1 font-medium text-white/85">{item.title}</p>
                  <p className="mt-3 leading-relaxed text-white/60">{item.body}</p><p className="mt-5 inline-flex rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-200">Live</p>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function Products() {
  return (
    <section id="products" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-20 lg:px-8 lg:py-28">
      <Reveal>
        <p className="text-xs uppercase tracking-[0.25em] text-[#8fb0ff]">Products</p>
        <h2 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">Everything in one platform</h2>
      </Reveal>
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product, i) => (
          <Reveal key={product.name} delay={(i % 3) * 0.08}>
            <article className="h-full rounded-xl border border-line bg-panel p-7 transition hover:border-accent/50">
              <h3 className="text-xl font-medium">{product.name}</h3>
              <p className="mt-3 leading-relaxed text-white/60">{product.body}</p><p className="mt-5 inline-flex rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-200">Live</p>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function Developer() {
  return (
    <section id="developer" className="scroll-mt-24 border-y border-line bg-white/[0.015]">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 lg:grid-cols-2 lg:px-8 lg:py-28">
        <Reveal>
          <KeyRound size={28} className="text-[#8fb0ff]" />
          <p className="mt-6 text-xs uppercase tracking-[0.25em] text-[#8fb0ff]">Developer</p>
          <h2 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">{developer.title}</h2>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-white/65">{developer.body}</p>
          <div className="mt-8 flex flex-wrap gap-5">
            <Link href={site.appUrl} className="inline-flex items-center gap-2 font-medium text-[#8fb0ff] hover:underline">
              Get an API key <ArrowRight size={18} />
            </Link>
            <a href="/sdk/b1.js" className="inline-flex items-center gap-2 font-medium text-white/80 hover:text-white">
              View the SDK <ArrowRight size={18} />
            </a>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <pre className="overflow-x-auto rounded-xl border border-line bg-panel p-7 text-sm leading-relaxed text-white/80">{developer.code}</pre>
        </Reveal>
      </div>
      <div className="mx-auto grid max-w-7xl gap-5 px-5 pb-20 sm:grid-cols-2 lg:grid-cols-4 lg:px-8 lg:pb-28">
        {trustPoints.map((point, i) => (
          <Reveal key={point.title} delay={i * 0.07} className="h-full">
            <article className="h-full rounded-xl border border-line bg-panel p-6">
              <ShieldCheck size={22} className="text-[#8fb0ff]" />
              <h3 className="mt-4 font-semibold">{point.title}</h3>
              <p className="mt-2 leading-relaxed text-white/60">{point.body}</p>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function Token() {
  return (
    <section id="token" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-20 lg:px-8 lg:py-28">
      <Reveal>
        <div className="rounded-xl border border-line bg-panel p-8 sm:p-12">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="max-w-2xl">
              <Landmark size={28} className="text-[#8fb0ff]" />
              <h2 className="mt-6 text-4xl font-semibold tracking-tight">{token.title}</h2>
              <p className="mt-4 text-lg leading-relaxed text-white/65">{token.body}</p>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-4 py-2 text-sm text-white/85">
              <Coins size={16} className="text-[#8fb0ff]" /> {token.status}
            </span>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export function Footer() {
  const columns = [
    { title: "Platform", links: [{ label: "Agents", href: "#agents" }, { label: "Pricing", href: "#pricing" }, { label: "Roadmap", href: "#roadmap" }] },
    { title: "Build", links: [{ label: "Developers", href: "#developer" }, { label: "SDK", href: "/sdk/b1.js" }, { label: "Launch App", href: site.appUrl }, { label: "FAQ", href: "#faq" }, { label: "Contact", href: "#contact" }] },
    { title: "Community", links: [{ label: `X ${site.xHandle}`, href: site.xUrl }, { label: "GitHub B1labsfun/b1", href: site.githubUrl }] },
    { title: "Legal", links: [{ label: "Privacy", href: "/privacy" }, { label: "Terms", href: "/terms" }, { label: "Token notice", href: "/token-notice" }] },
  ];
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(4,1fr)] lg:px-8">
        <div>
          <div className="flex items-center gap-3">
            <Image src={site.logo} alt="B1" width={72} height={36} className="h-9 w-auto object-contain" />
            <div>
              <p className="text-sm text-white/70">{site.tagline}</p><p className="mt-2 font-display text-lg font-bold text-white/85">We Build. We Create. We Expand.</p>
            </div>
          </div>
          <div className="mt-6 flex gap-3">
            <a href={site.githubUrl} target="_blank" rel="noopener noreferrer" aria-label="B1 on GitHub" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-white/80 transition hover:border-accent/60 hover:text-white"><GithubIcon size={19} /></a>
            <a href={site.xUrl} target="_blank" rel="noopener noreferrer" aria-label="B1 on X" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line font-semibold text-white/80 transition hover:border-accent/60 hover:text-white">X</a>
          </div>
        </div>
        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <p className="text-xs uppercase tracking-[0.25em] text-white/70">{column.title}</p>
            <ul className="mt-5 space-y-3">
              {column.links.map((link) => (
                <li key={link.label}><a href={link.href} {...(link.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="text-white/70 transition hover:text-white">{link.label}</a></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-sm text-white/70 lg:px-8">
          <p>B1 · {site.title}</p>
          <p>{site.description}</p>
        </div>
      </div>
    </footer>
  );
}
