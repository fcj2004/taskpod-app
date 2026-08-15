"use client";

import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { signOut } from "next-auth/react";
import {
  BarChart3,
  Bell,
  Download,
  History,
  LayoutDashboard,
  LogOut,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  Sun,
} from "lucide-react";
import type { BootstrapData, Task } from "@/lib/types";
import { DashboardView } from "@/components/DashboardView";
import { AnalyticsView } from "@/components/AnalyticsView";
import { AiView } from "@/components/AiView";
import { TeamView } from "@/components/TeamView";
import { ActivityView } from "@/components/ActivityView";
import { TaskDetailModal } from "@/components/TaskDetailModal";
import { TaskFormModal } from "@/components/TaskFormModal";
import { GlobalSearch } from "@/components/GlobalSearch";
import { NotificationsPanel } from "@/components/NotificationsPanel";
import { deleteJson, postJson } from "@/lib/client-utils";

type View = "dashboard" | "analytics" | "ai" | "activity" | "team";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export function TaskPodApp() {
  const { data, error, isLoading, mutate } = useSWR<BootstrapData>("/api/bootstrap", fetcher);
  const [view, setView] = useState<View>("dashboard");
  const [projectId, setProjectId] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState<{ mode: "create" | "edit"; taskId?: string } | null>(null);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.body.classList.toggle("dark", theme === "dark");
    localStorage.setItem("taskpod-theme", theme);
  }, [theme]);

  useEffect(() => {
    const stored = localStorage.getItem("taskpod-theme");
    if (stored === "dark" || stored === "light") setTheme(stored);
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
        setNotifOpen(false);
        setExportOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 1800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const activeProject = useMemo(() => {
    if (!data || !data.projects.length) return null;
    return data.projects.find((p) => p.id === projectId) ?? data.projects[0];
  }, [data, projectId]);

  useEffect(() => {
    if (activeProject && activeProject.id !== projectId) {
      setProjectId(activeProject.id);
    }
  }, [activeProject, projectId]);

  const selectedTask = useMemo(() => {
    if (!activeProject || !selectedTaskId) return null;
    return activeProject.tasks.find((t) => t.id === selectedTaskId) ?? null;
  }, [activeProject, selectedTaskId]);

  async function refresh() {
    await mutate();
  }

  function showToast(msg: string) {
    setToast(msg);
  }

  async function handleMoveStatus(taskId: string, status: Task["status"]) {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("更新失败");
      await refresh();
      showToast("任务状态已更新");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "更新失败");
    }
  }

  async function handleMoveDue(taskId: string, dueDate: string) {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dueDate }),
      });
      if (!res.ok) throw new Error("更新失败");
      await refresh();
      showToast("任务截止日已更新");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "更新失败");
    }
  }

  async function handleReset() {
    if (!window.confirm("确定重置所有演示数据吗？已注册的账号也会被清除。")) return;
    try {
      await postJson("/api/reset");
      await signOut({ callbackUrl: "/login" });
    } catch (e) {
      showToast(e instanceof Error ? e.message : "重置失败");
    }
  }

  async function handleDeleteProject(pid: string) {
    if (!window.confirm("确定删除该项目吗？项目内任务也会一并删除。")) return;
    try {
      await deleteJson(`/api/projects/${pid}`);
      await refresh();
      setProjectId(null);
      showToast("项目已删除");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "删除失败");
    }
  }

  if (isLoading) {
    return <div className="state"><h3>加载中…</h3></div>;
  }

  if (error || !data) {
    return (
      <div className="state error">
        <div className="ico">⚠</div>
        <h3>数据加载失败</h3>
        <p>请检查网络后重试。</p>
        <button className="btn btn-primary" onClick={() => mutate()}>重试</button>
      </div>
    );
  }

  if (!activeProject) {
    return (
      <div className="state empty">
        <div className="ico">📁</div>
        <h3>还没有项目</h3>
        <p>创建一个项目开始协作。</p>
        <button className="btn btn-primary" onClick={() => setProjectModalOpen(true)}>新建项目</button>
      </div>
    );
  }

  const navItems: { key: View; label: string; icon: React.ReactNode }[] = [
    { key: "dashboard", label: "工作台", icon: <LayoutDashboard size={17} /> },
    { key: "analytics", label: "数据看板", icon: <BarChart3 size={17} /> },
    { key: "ai", label: "AI 助手", icon: <Sparkles size={17} /> },
    { key: "activity", label: "动态", icon: <History size={17} /> },
  ];

  const titles: Record<View, { title: string; crumb: string }> = {
    dashboard: { title: "工作台", crumb: `/ ${activeProject.name}` },
    analytics: { title: "数据看板", crumb: `/ ${activeProject.name}` },
    ai: { title: "AI 助手", crumb: "/ 智能协作" },
    activity: { title: "动态", crumb: "/ 协作记录" },
    team: { title: "团队与权限", crumb: "/ 设置" },
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="logo">舱</div>
          <div>
            <div className="name">任务舱</div>
            <div className="sub">TaskPod · 全栈版</div>
          </div>
        </div>
        <nav className="nav">
          <div className="nav-group">工作区</div>
          {navItems.map((item) => (
            <button
              key={item.key}
              className={`nav-item ${view === item.key ? "active" : ""}`}
              onClick={() => setView(item.key)}
            >
              <span className="ico">{item.icon}</span>
              {item.label}
            </button>
          ))}

          <div className="nav-group">
            <span>项目</span>
          </div>
          {data.projects.map((p) => (
            <div
              key={p.id}
              className={`project-item ${activeProject.id === p.id ? "active" : ""}`}
              onClick={() => {
                setProjectId(p.id);
                setView("dashboard");
              }}
            >
              <span className="project-dot" style={{ background: p.color }} />
              <span style={{ flex: 1 }}>{p.name}</span>
              {activeProject.id === p.id && activeProject.role === "OWNER" && (
                <button
                  className="project-del"
                  title="删除项目"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteProject(p.id);
                  }}
                >
                  ×
                </button>
              )}
            </div>
          ))}
          <button className="nav-item add" onClick={() => setProjectModalOpen(true)}>
            ＋ 新建项目
          </button>

          <div className="nav-group">设置</div>
          <button
            className={`nav-item ${view === "team" ? "active" : ""}`}
            onClick={() => setView("team")}
          >
            <span className="ico"><Settings size={17} /></span>
            团队与权限
          </button>
        </nav>
        <div className="side-foot">
          <div className="avatar" style={{ background: data.user.color }}>{data.user.name.charAt(0)}</div>
          <div className="who">
            {data.user.name}
            <br />
            <small>{activeProject.role === "OWNER" ? "Owner" : "Member"}</small>
          </div>
          <span className="identity">{activeProject.role === "OWNER" ? "Owner" : "Member"}</span>
          <button
            className="signout"
            title="重置演示数据"
            onClick={handleReset}
          >
            <RotateCcw size={15} />
          </button>
          <button className="signout" title="退出登录" onClick={() => signOut({ callbackUrl: "/login" })}>
            <LogOut size={15} />
          </button>
        </div>
      </aside>

      <main className="stage">
        <header className="topbar">
          <div className="title">
            {titles[view].title}
            <span className="crumb">{titles[view].crumb}</span>
          </div>
          <div className="actions">
            <button className="icon-btn" title="全局搜索 Ctrl+K" onClick={() => setSearchOpen(true)}>
              <Search size={16} />
            </button>
            <button className="icon-btn" title="切换主题" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
              {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
            </button>
            <button className="notif-btn" title="通知" onClick={() => setNotifOpen(!notifOpen)}>
              <Bell size={17} />
              <span className={`badge ${data.notifications.some((n) => !n.read) ? "show" : ""}`}>
                {data.notifications.filter((n) => !n.read).length}
              </span>
            </button>
            <button className="icon-btn" title="导出" onClick={() => setExportOpen(!exportOpen)}>
              <Download size={16} />
            </button>
            {view === "dashboard" && (
              <>
                <button className="btn btn-primary btn-sm" onClick={() => setFormOpen({ mode: "create" })}>
                  <Plus size={15} /> 新建任务
                </button>
              </>
            )}
            {view === "ai" && (
              <button className="btn btn-soft btn-sm" onClick={() => showToast("AI 已接入（演示）")}>
                ✦ 已接入 AI
              </button>
            )}
          </div>
          {exportOpen && (
            <div className="export-menu">
              <button
                onClick={() => {
                  window.open(`/api/export?projectId=${activeProject.id}&format=md`);
                  setExportOpen(false);
                }}
              >
                导出 Markdown 周报
              </button>
              <button
                onClick={() => {
                  window.open(`/api/export?projectId=${activeProject.id}&format=json`);
                  setExportOpen(false);
                }}
              >
                导出 JSON
              </button>
            </div>
          )}
        </header>

        <div className="screen-wrap">
          {view === "dashboard" && (
            <DashboardView
              project={activeProject}
              onOpenTask={setSelectedTaskId}
              onMoveStatus={handleMoveStatus}
              onMoveDue={handleMoveDue}
              onToast={showToast}
            />
          )}
          {view === "analytics" && (
            <AnalyticsView project={activeProject} onOpenTask={setSelectedTaskId} />
          )}
          {view === "ai" && (
            <AiView project={activeProject} onChanged={refresh} onToast={showToast} />
          )}
          {view === "activity" && (
            <ActivityView
              activities={data.activities}
              projects={data.projects}
              onOpenTask={(taskId, pid) => {
                setProjectId(pid);
                setSelectedTaskId(taskId);
              }}
            />
          )}
          {view === "team" && (
            <TeamView
              project={activeProject}
              currentUserId={data.user.id}
              activities={data.activities}
              onChanged={refresh}
              onToast={showToast}
            />
          )}
        </div>
      </main>

      {notifOpen && (
        <NotificationsPanel
          items={data.notifications}
          onClose={() => setNotifOpen(false)}
          onOpenTask={(taskId) => {
            if (taskId) setSelectedTaskId(taskId);
            setNotifOpen(false);
          }}
          onReadAll={async () => {
            await fetch("/api/notifications", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({}),
            });
            await refresh();
          }}
          onChanged={refresh}
          onToast={showToast}
        />
      )}

      {searchOpen && (
        <GlobalSearch
          projects={data.projects}
          onClose={() => setSearchOpen(false)}
          onOpenTask={(taskId, pid) => {
            setProjectId(pid);
            setSelectedTaskId(taskId);
            setSearchOpen(false);
          }}
          onSwitchProject={(pid) => {
            setProjectId(pid);
            setView("dashboard");
            setSearchOpen(false);
          }}
        />
      )}

      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          project={activeProject}
          currentUserId={data.user.id}
          activities={data.activities}
          onClose={() => setSelectedTaskId(null)}
          onChanged={refresh}
          onToast={showToast}
          onEdit={() => {
            setFormOpen({ mode: "edit", taskId: selectedTask.id });
            setSelectedTaskId(null);
          }}
        />
      )}

      {formOpen && (
        <TaskFormModal
          project={activeProject}
          task={formOpen.mode === "edit" ? activeProject.tasks.find((t) => t.id === formOpen.taskId) ?? null : null}
          currentUserId={data.user.id}
          onClose={() => setFormOpen(null)}
          onSaved={async () => {
            await refresh();
            setFormOpen(null);
          }}
          onToast={showToast}
        />
      )}

      {projectModalOpen && (
        <ProjectModal
          onClose={() => setProjectModalOpen(false)}
          onCreated={async (id) => {
            await refresh();
            setProjectId(id);
            setProjectModalOpen(false);
            setView("dashboard");
          }}
          onToast={showToast}
        />
      )}

      <div className={`toast ${toast ? "show" : ""}`}>{toast}</div>
      <div className="proto-note">
        <span className="pulse" />
        全栈增强版 · 数据已入库
      </div>
    </div>
  );
}

function ProjectModal({
  onClose,
  onCreated,
  onToast,
}: {
  onClose: () => void;
  onCreated: (id: string) => void;
  onToast: (msg: string) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("#4F46E5");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      const data = await postJson("/api/projects", { name, description, color });
      onCreated(data.project.id);
      onToast("项目已创建");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "创建失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="overlay show" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>新建项目</h3>
          <button className="x-btn" onClick={onClose}>×</button>
        </div>
        <form onSubmit={submit}>
          <div className="modal-body">
            <div className="field">
              <label htmlFor="project-name">项目名称</label>
              <input id="project-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="例如：Q3 增长计划" required />
            </div>
            <div className="field">
              <label htmlFor="project-desc">项目描述</label>
              <textarea id="project-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="这个项目要解决什么问题" />
            </div>
            <div className="field">
              <label>项目颜色</label>
              <div className="viewtoggle">
                {["#4F46E5", "#0EA5E9", "#10B981", "#F59E0B", "#EF4444", "#7C3AED"].map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`vbtn ${color === c ? "active" : ""}`}
                    style={{ background: color === c ? c : undefined, color: color === c ? "#fff" : undefined }}
                    onClick={() => setColor(c)}
                  >
                    {c.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="modal-foot">
            <button type="button" className="btn btn-ghost" onClick={onClose}>取消</button>
            <button type="submit" className="btn btn-primary" disabled={loading || !name.trim()}>
              {loading ? "创建中…" : "创建项目"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
