"use client";

import { useMemo } from "react";
import type { Project } from "@/lib/types";
import { STATUS_TEXT, fmtDate, isOverdue } from "@/lib/client-utils";

type Props = {
  project: Project;
  onOpenTask: (taskId: string) => void;
};

export function AnalyticsView({ project, onOpenTask }: Props) {
  const stats = useMemo(() => {
    const tasks = project.tasks;
    const done = tasks.filter((t) => t.status === "DONE").length;
    const doing = tasks.filter((t) => t.status === "DOING").length;
    const overdue = tasks.filter((t) => isOverdue(t));
    const nextWeek = tasks.filter((t) => {
      if (!t.dueDate || t.status === "DONE") return false;
      const diff = (new Date(t.dueDate).getTime() - Date.now()) / 86400000;
      return diff >= 0 && diff <= 7;
    });
    return {
      total: tasks.length,
      done,
      doing,
      overdue: overdue.length,
      nextWeek: nextWeek.length,
    };
  }, [project.tasks]);

  const statusRows = useMemo(() => {
    const counts: Record<string, number> = { TODO: 0, DOING: 0, DONE: 0 };
    project.tasks.forEach((t) => {
      counts[t.status] += 1;
    });
    const max = Math.max(1, ...Object.values(counts));
    return (["TODO", "DOING", "DONE"] as const).map((status) => ({
      status,
      label: STATUS_TEXT[status],
      count: counts[status],
      pct: Math.round((counts[status] / max) * 100),
      color: status === "DONE" ? "var(--success)" : status === "DOING" ? "var(--primary)" : "var(--muted)",
    }));
  }, [project.tasks]);

  const priorityRows = useMemo(() => {
    const counts: Record<string, number> = { P0: 0, P1: 0, P2: 0 };
    project.tasks.forEach((t) => {
      counts[t.priority] += 1;
    });
    const max = Math.max(1, ...Object.values(counts));
    return (["P0", "P1", "P2"] as const).map((priority) => ({
      priority,
      count: counts[priority],
      pct: Math.round((counts[priority] / max) * 100),
      color: priority === "P0" ? "var(--danger)" : priority === "P1" ? "var(--warning)" : "var(--primary)",
    }));
  }, [project.tasks]);

  const memberLoad = useMemo(() => {
    const map = new Map<string, { name: string; color: string; count: number; doing: number; overdue: number }>();
    project.tasks.forEach((t) => {
      const key = t.owner?.id ?? "unassigned";
      const name = t.owner?.name ?? "未分配";
      const color = t.owner?.color ?? "#9CA3AF";
      const row = map.get(key) ?? { name, color, count: 0, doing: 0, overdue: 0 };
      row.count += 1;
      if (t.status === "DOING") row.doing += 1;
      if (isOverdue(t)) row.overdue += 1;
      map.set(key, row);
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [project.tasks]);

  const upcoming = useMemo(
    () =>
      project.tasks
        .filter((t) => t.status !== "DONE" && t.dueDate)
        .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
        .slice(0, 6),
    [project.tasks],
  );

  return (
    <div className="analytics">
      <div className="stat-grid">
        <StatCard label="总任务" value={stats.total} sub={`${project.tasks.filter((t) => t.subtasks.length).length} 个任务包含子任务`} />
        <StatCard label="已完成" value={stats.done} sub={`完成率 ${stats.total ? Math.round((stats.done / stats.total) * 100) : 0}%`} accent="var(--success)" />
        <StatCard label="进行中" value={stats.doing} sub={`${stats.nextWeek} 项将在 7 天内到期`} accent="var(--primary)" />
        <StatCard label="已逾期" value={stats.overdue} sub={stats.overdue ? "需要尽快处理" : "团队节奏很好"} accent="var(--danger)" />
      </div>

      <div className="analytics-grid">
        <div className="chart-card">
          <h3>状态分布</h3>
          {statusRows.map((row) => (
            <div className="bar-row" key={row.status}>
              <div>{row.label}</div>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${row.pct}%`, background: row.color }} />
              </div>
              <div>{row.count}</div>
            </div>
          ))}
        </div>
        <div className="chart-card">
          <h3>优先级分布</h3>
          {priorityRows.map((row) => (
            <div className="bar-row" key={row.priority}>
              <div>{row.priority}</div>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${row.pct}%`, background: row.color }} />
              </div>
              <div>{row.count}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="analytics-grid">
        <div className="chart-card">
          <h3>成员负载</h3>
          {memberLoad.map((m) => (
            <div className="member-load-row" key={m.name}>
              <div className="load-avatar">
                <span className="avatar" style={{ background: m.color, width: 26, height: 26, fontSize: 11 }}>{m.name.charAt(0)}</span>
                {m.name}
              </div>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${Math.min(100, Math.max(8, (m.count / Math.max(1, memberLoad[0]?.count ?? 1)) * 100))}%`, background: m.color }} />
              </div>
              <div>{m.count} 项{m.overdue ? ` · ${m.overdue} 逾期` : ""}</div>
            </div>
          ))}
        </div>
        <div className="chart-card">
          <h3>最近到期</h3>
          {upcoming.length === 0 ? (
            <div className="empty-note">暂无未完成任务</div>
          ) : (
            upcoming.map((t) => (
              <div key={t.id} className="member-load-row" style={{ cursor: "pointer" }} onClick={() => onOpenTask(t.id)}>
                <div className="lv-title">{t.title}</div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${isOverdue(t) ? 100 : Math.max(10, 100 - Math.round((new Date(t.dueDate!).getTime() - Date.now()) / 86400000) * 12)}%`, background: isOverdue(t) ? "var(--danger)" : "var(--warning)" }} />
                </div>
                <div className={isOverdue(t) ? "due overdue" : ""}>{fmtDate(t.dueDate)}</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: number;
  sub: string;
  accent?: string;
}) {
  return (
    <div className="stat-card">
      <div className="label">{label}</div>
      <div className="value" style={{ color: accent }}>{value}</div>
      <div className="sub">{sub}</div>
    </div>
  );
}

