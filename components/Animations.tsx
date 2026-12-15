"use client";
import {useEffect,useRef,useState} from "react";
import Image from "next/image";
import Link from "next/link";
export function Loader(){const[done,setDone]=useState(false);const[pct,setPct]=useState(0);
useEffect(()=>{if(matchMedia("(prefers-reduced-motion: reduce)").matches){setDone(true);return}
let p=0;const t=setInterval(()=>{p=Math.min(100,p+25);setPct(p);if(p>=100){clearInterval(t);setTimeout(()=>setDone(true),120)}},90);return()=>clearInterval(t)},[]);
if(done)return null;return <button type="button" onClick={()=>setDone(true)} className="loader" aria-label="Skip loading"><Image src="/assets/logo.png" alt="" width={160} height={80} className="h-20 w-auto object-contain" priority/><span className="loader-bar"><span style={{width:pct+"%"}}/></span><span className="font-mono2 text-xs tracking-[.3em] text-white/60">{pct}% · Tap to skip</span></button>}
export function RevealObserver(){useEffect(()=>{const els=document.querySelectorAll("section,footer");els.forEach(e=>e.classList.add("reveal-init"));
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("reveal-in");io.unobserve(e.target)}}),{threshold:0,rootMargin:"0px 0px -5% 0px"});
els.forEach(e=>io.observe(e));return()=>io.disconnect()},[]);return null}
export function HoldDiscover(){const[held,setHeld]=useState(false);const timer=useRef<any>(null);const heldAt=useRef(0);
const start=()=>{timer.current=setTimeout(()=>{setHeld(true);heldAt.current=Date.now()},450)};
const end=()=>clearTimeout(timer.current);
const toggle=()=>{if(Date.now()-heldAt.current>600)setHeld(v=>!v)};
return <section className="border-b border-line py-24 text-center select-none">
<p className="font-mono2 text-xs uppercase tracking-[.3em] text-[#8fb0ff]">Discover B1</p>
<button aria-pressed={held} aria-label="Tap, click, press Enter, or hold to discover B1" onClick={toggle} onPointerDown={start} onPointerUp={end} onPointerLeave={end}
className={"hold-orb mx-auto mt-10 flex h-44 w-44 items-center justify-center rounded-full border transition-all duration-700 "+(held?"scale-110 border-[#2f5bff] bg-[#2f5bff]/20 shadow-[0_0_90px_rgba(47,91,255,.55)]":"border-white/20 bg-white/[.03]")}>
<Image src="/assets/logo.png" alt="B1" width={110} height={55} className="h-auto w-[110px] object-contain"/></button>
<p className={"mt-8 font-display text-3xl font-bold transition-opacity duration-500 "+(held?"opacity-100":"opacity-30")}>{held?"We build. We own. We contribute.":"Tap, click, or hold"}</p>
{held&&<Link href="/app" className="mt-7 inline-flex rounded-full bg-white px-6 py-3 font-semibold text-black transition hover:bg-[#8fb0ff]">Launch App</Link>}
</section>}
