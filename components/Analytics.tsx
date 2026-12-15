"use client";
import { useEffect } from "react";

// Events are batched client-side: page view + clicks flush together
// after 4s or when the page hides, so one visit costs one API call.
type Ev = { event: string; path: string; agent_slug?: string };
let queue: Ev[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

function flush() {
  if (timer) { clearTimeout(timer); timer = null; }
  if (!queue.length) return;
  const events = queue.splice(0, 20);
  const body = JSON.stringify({ events });
  if (navigator.sendBeacon) {
    navigator.sendBeacon("/api/events", new Blob([body], { type: "application/json" }));
  } else {
    fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
  }
}

function track(event: string, agentSlug?: string | null) {
  if (navigator.doNotTrack === "1") return;
  if (event === "page_view") {
    try {
      const key = "b1_pv_" + window.location.pathname;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch { /* storage unavailable: still track */ }
  }
  queue.push({ event, path: window.location.pathname, agent_slug: agentSlug || undefined });
  if (queue.length >= 10) flush();
  else if (!timer) timer = setTimeout(flush, 4000);
}

export default function Analytics() {
  useEffect(() => {
    track("page_view");
    const onClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement).closest("a");
      if (!link) return;
      const href = link.getAttribute("href") || "";
      const url = new URL(href, window.location.origin);
      const agent = url.searchParams.get("agent");
      if (url.pathname === "/app" && agent) track("agent_try_click", agent);
      else if (url.pathname === "/app") track("launch_app_click");
    };
    const onHide = () => { if (document.visibilityState === "hidden") flush(); };
    document.addEventListener("click", onClick);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
    };
  }, []);
  return null;
}
