"use client";
import React, { useCallback, useEffect, useState } from "react";
import { Menu } from "lucide-react";
import { api, post, type Agent, type Task, type Usage, type User } from "./api";
import AuthPanel from "./AuthPanel";
import Sidebar, { type View } from "./Sidebar";
import Overview from "./Overview";
import AgentsView from "./AgentsView";
import TasksView from "./TasksView";
import ChatView from "./ChatView";
import UsageView from "./UsageView";
import DocumentsView from "./DocumentsView";
import { StudioView, WorkflowsView } from "./StudioWorkflows";
import { DevelopersView, MetalView, PayView, ProfilesView } from "./PlatformViews";
import { AdminView, ApprovalsView, PlansView, SettingsView, TokenView } from "./AccountViews";
import { Spinner } from "./ui";

const VIEWS: View[] = ["overview", "chat", "tasks", "discover", "favorites", "studio", "workflows",
  "documents", "metal", "pay", "developers", "profiles", "usage", "plans", "approvals", "token", "settings", "admin"];

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [view, setViewState] = useState<View>("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [usage, setUsage] = useState<Usage | null>(null);
  const [focusTask, setFocusTask] = useState<string | number | null>(null);

  const setView = useCallback((v: View) => {
    setViewState(v);
    const url = new URL(window.location.href);
    url.searchParams.set("view", v);
    window.history.replaceState(null, "", url);
  }, []);

  const refresh = useCallback(async () => {
    const [a, t, u] = await Promise.allSettled([
      api<{ agents: Agent[] }>("/api/agents"),
      api<{ tasks: Task[] }>("/api/tasks"),
      api<Usage>("/api/usage"),
    ]);
    if (a.status === "fulfilled") setAgents(a.value.agents || []);
    if (t.status === "fulfilled") setTasks(t.value.tasks || []);
    if (u.status === "fulfilled") setUsage(u.value);
  }, []);

  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get("view") as View | null;
    if (initial && VIEWS.includes(initial)) setViewState(initial);
    api<{ user: User | null }>("/api/auth")
      .then((d) => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);
  useEffect(() => { if (user) refresh(); }, [user, refresh]);

  async function runTask(input: string, slug: string, documentId?: string | number) {
    const data = await post<{ task: Task }>("/api/tasks", {
      input, ...(slug ? { agent_slug: slug } : {}),
      ...(documentId ? { document_id: documentId } : {}),
      idempotency_key: `web-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    });
    await refresh();
    if (data.task?.id) { setFocusTask(data.task.id); setView("tasks"); }
  }
  async function logout() {
    try { await post("/api/auth", { action: "logout" }); } catch { /* session already gone */ }
    setUser(null); setAgents([]); setTasks([]); setUsage(null);
  }

  if (checking) return <main className="flex min-h-screen items-center justify-center"><Spinner label="Loading B1" /></main>;
  if (!user) return <AuthPanel onAuthed={(u) => setUser(u)} />;

  return (
    <div className="mx-auto flex w-full max-w-[1440px]">
      <Sidebar view={view} setView={setView} user={user} balance={usage?.balance}
        open={menuOpen} onClose={() => setMenuOpen(false)} onLogout={logout} />
      <main className="min-w-0 flex-1 px-5 py-6 sm:px-8 lg:py-8">
        <button className="mb-5 flex items-center gap-2 text-sm text-white/70 lg:hidden" onClick={() => setMenuOpen(true)}>
          <Menu size={20} /> Menu
        </button>
        {view === "overview" && (
          <Overview user={user} agents={agents} tasks={tasks} usage={usage} refresh={refresh}
            setView={setView} openTask={(id) => { setFocusTask(id); setView("tasks"); }} />
        )}
        {view === "discover" && <AgentsView agents={agents} refresh={refresh} runTask={runTask} />}
        {view === "favorites" && <AgentsView agents={agents} favoritesOnly refresh={refresh} runTask={runTask} />}
        {view === "tasks" && <TasksView tasks={tasks} refresh={refresh} focusId={focusTask} />}
        {view === "chat" && <ChatView agents={agents} refresh={refresh} />}
        {view === "usage" && <UsageView usage={usage} />}
        {view === "documents" && <DocumentsView agents={agents} runTask={runTask} />}
        {view === "studio" && <StudioView refresh={refresh} />}
        {view === "workflows" && <WorkflowsView agents={agents} />}
        {view === "metal" && <MetalView refresh={refresh} />}
        {view === "pay" && <PayView />}
        {view === "developers" && <DevelopersView />}
        {view === "profiles" && <ProfilesView />}
        {view === "plans" && <PlansView refresh={refresh} />}
        {view === "approvals" && <ApprovalsView refresh={refresh} />}
        {view === "token" && <TokenView refresh={refresh} />}
        {view === "settings" && <SettingsView user={user} />}
        {view === "admin" && <AdminView user={user} refresh={refresh} />}
      </main>
    </div>
  );
}
