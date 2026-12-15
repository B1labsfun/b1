"use client";
import dynamic from "next/dynamic";import Image from "next/image";import {site} from "@/lib/content";
const Scene=dynamic(()=>import("./Scene3D"),{ssr:false,loading:()=><div className="orb flex h-[78%] w-[78%] items-center justify-center"><Image src={site.logo} alt="" width={220} height={110} className="relative z-10 h-auto w-[55%] object-contain"/></div>});
export default function HeroOrb(){return <div className="relative mx-auto flex aspect-square w-full max-w-[430px] items-center justify-center" aria-hidden><Scene/></div>}
