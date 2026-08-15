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
      cls: status === "DONE" ? "success" : status === "DOING" ? "" : "warning",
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
      cls: priority === "P0" ? "danger" : priority === "P1" ? "warning" : "",
    }));
  }, [project.tasks]);

  const memberLoad = useMemo(() => {
    const map = new Map<string, { name: string; color: string; count: number; overdue: number }>();
    project.tasks.forEach((t) => {
      const key = t.owner?.id ?? "unassigned";
      const name = t.owner?.name ?? "未分配";
      const color = t.owner?.color ?? "#9CA3AF";
      const row = map.get(key) ?? { name, color, count: 0, overdue: 0 };
      row.count += 1;
      if (isOverdue(t)) row.overdue += 1;
      map.set(key, row);
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [project.tasks]);

  const trend = useMemo(() => {
    const days: { label: string; count: number }[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const count = project.tasks.filter((t) => {
        const created = new Date(t.createdAt);
        const ck = `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, "0")}-${String(created.getDate()).padStart(2, "0")}`;
        return ck === key;
      }).length;
      days.push({ label: `${d.getMonth() + 1}/${d.getDate()}`, count });
    }
    const max = Math.max(1, ...days.map((d) => d.count));
    return { days, max };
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
      <div className="stats-grid">
        <StatCard label="总任务" num={stats.total} sub={`${project.tasks.filter((t) => t.subtasks.length).length} 个任务包含子任务`} icon="📋" />
        <StatCard label="已完成" num={stats.done} sub={`完成率 ${stats.total ? Math.round((stats.done / stats.total) * 100) : 0}%`} icon="✅" />
        <StatCard label="进行中" num={stats.doing} sub={`${stats.nextWeek} 项将在 7 天内到期`} icon="⏳" />
        <StatCard label="已逾期" num={stats.overdue} sub={stats.overdue ? "需要尽快处理" : "团队节奏很好"} icon="⚠️" />
      </div>

      <div className="dash-grid">
        <div className="card dash-card">
          <h3 className="section-h" style={{ marginTop: 0 }}>状态分布</h3>
          {statusRows.map((row) => (
            <div className="bar-row" key={row.status}>
              <div>{row.label}</div>
              <div className="bar-track">
                <div className={`bar-fill ${row.cls}`} style={{ width: `${row.pct}%` }} />
              </div>
              <div>{row.count}</div>
            </div>
          ))}
        </div>
        <div className="card dash-card">
          <h3 className="section-h" style={{ marginTop: 0 }}>优先级分布</h3>
          {priorityRows.map((row) => (
            <div className="bar-row" key={row.priority}>
              <div>{row.priority}</div>
              <div className="bar-track">
                <div className={`bar-fill ${row.cls}`} style={{ width: `${row.pct}%` }} />
              </div>
              <div>{row.count}</div>
            </div>
          ))}
        </div>
        <div className="card dash-card">
          <h3 className="section-h" style={{ marginTop: 0 }}>最近 7 天新增</h3>
          <div className="trend">
            {trend.days.map((day) => (
              <div className="trend-col" key={day.label}>
                <div
                  className="trend-bar"
                  style={{ height: `${Math.max(6, (day.count / trend.max) * 100)}%` }}
                >
                  {day.count > 0 && <span className="cnt">{day.count}</span>}
                </div>
                <span>{day.label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card dash-card">
          <h3 className="section-h" style={{ marginTop: 0 }}>成员负载</h3>
          {memberLoad.map((m) => (
            <div className="work-row" key={m.name}>
              <span className="avatar" style={{ background: m.color, width: 28, height: 28, fontSize: 11 }}>
                {m.name.charAt(0)}
              </span>
              <span>{m.name}</span>
              <span className="work-load">
                {m.count} 项{m.overdue ? ` · ${m.overdue} 逾期` : ""}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="card dash-card">
        <h3 className="section-h" style={{ marginTop: 0 }}>最近到期</h3>
        {upcoming.length === 0 ? (
          <div className="empty-note">暂无未完成任务</div>
        ) : (
          upcoming.map((t) => (
            <div className="work-row" key={t.id} style={{ cursor: "pointer" }} onClick={() => onOpenTask(t.id)}>
              <span className="avatar" style={{ background: t.owner?.color ?? "#9CA3AF", width: 28, height: 28, fontSize: 11 }}>
                {t.owner ? t.owner.name.charAt(0) : "?"}
              </span>
              <span style={{ fontWeight: 600 }}>{t.title}</span>
              <span className={`work-load ${isOverdue(t) ? "due overdue" : ""}`}>{fmtDate(t.dueDate)}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function StatCard({
  label,
  num,
  sub,
  icon,
}: {
  label: string;
  num: number;
  sub: string;
  icon: string;
}) {
  return (
    <div className="card stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-num">{num}</div>
      <div className="stat-sub">{sub}</div>
      <span className="stat-ico">{icon}</span>
    </div>
  );
}

