import type { Metadata } from "next";
import Dashboard from "@/components/dashboard/Dashboard";

export const metadata: Metadata = {
  title: "B1 App · Autonomous Intelligence Platform",
  description: "Discover agents, delegate tasks, chat, and track usage on B1.",
};

export default function AppPage() {
  return <Dashboard />;
}
