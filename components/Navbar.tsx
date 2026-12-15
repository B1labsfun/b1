"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";
import { nav, site } from "@/lib/content";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[#050607]/80 backdrop-blur-xl ">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 lg:px-8">
        <Link href="/" className="flex items-center gap-3">
          <Image src={site.logo} alt="B1" width={64} height={32} className="h-8 w-auto object-contain" priority />
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-8 font-mono2 text-xs uppercase tracking-[0.18em] text-white/70 lg:flex">
          {nav.map((item) => (
            <a key={item.href} href={item.href} className="transition hover:text-white">{item.label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link href={site.appUrl} className="hidden items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-[#8fb0ff] sm:inline-flex">
            Launch App <ArrowRight size={16} />
          </Link>
          <button aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(!open)} className="rounded-lg border border-line p-2 lg:hidden">
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-line px-5 py-4 lg:hidden">
          {nav.map((item) => (
            <a key={item.href} href={item.href} onClick={() => setOpen(false)} className="block py-2.5 text-white/80">{item.label}</a>
          ))}
          <Link href={site.appUrl} className="mt-3 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-white">
            Launch App <ArrowRight size={16} />
          </Link>
        </nav>
      )}
    </header>
  );
}
