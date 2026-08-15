"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  CalendarRange,
  LayoutGrid,
  List,
} from "lucide-react";
import type { Project, Task, TaskStatus } from "@/lib/types";
import {
  PRIORITY_CLASS,
  PRIORITY_TEXT,
  STATUS_TEXT,
  fmtDate,
  isOverdue,
} from "@/lib/client-utils";

type BoardView = "board" | "list" | "week" | "month";

type Props = {
  project: Project;
  onOpenTask: (taskId: string) => void;
  onMoveStatus: (taskId: string, status: TaskStatus) => Promise<void>;
  onMoveDue: (taskId: string, dueDate: string) => Promise<void>;
  onToast: (msg: string) => void;
};

export function DashboardView({
  project,
  onOpenTask,
  onMoveStatus,
  onMoveDue,
  onToast,
}: Props) {
  const [statusFilter, setStatusFilter] = useState<"all" | "doing" | "overdue">("all");
  const [text, setText] = useState("");
  const [prio, setPrio] = useState<"all" | Task["priority"]>("all");
  const [view, setView] = useState<BoardView>("board");
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [monthOffset, setMonthOffset] = useState(0);

  const tasks = useMemo(() => {
    return project.tasks.filter((t) => {
      if (statusFilter === "doing" && t.status !== "DOING") return false;
      if (statusFilter === "overdue" && !isOverdue(t)) return false;
      if (text && !t.title.toLowerCase().includes(text.toLowerCase())) return false;
      if (prio !== "all" && t.priority !== prio) return false;
      return true;
    });
  }, [project.tasks, statusFilter, text, prio]);

  function startDrag(taskId: string) {
    setDragTaskId(taskId);
  }

  function dropStatus(status: TaskStatus) {
    if (dragTaskId) {
      void onMoveStatus(dragTaskId, status);
      setDragTaskId(null);
    }
  }

  function dropDay(dateStr: string) {
    if (dragTaskId) {
      void onMoveDue(dragTaskId, dateStr);
      setDragTaskId(null);
    }
  }

  const weekDays = useMemo(() => {
    const today = new Date();
    const dow = today.getDay();
    const monday = new Date(today);
    monday.setDate(today.getDate() - (dow === 0 ? 6 : dow - 1));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return d;
    });
  }, []);

  const monthDays = useMemo(() => {
    const now = new Date();
    const first = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const cells: Date[] = [];
    for (let i = 0; i < startOffset; i += 1) {
      const d = new Date(first);
      d.setDate(first.getDate() - (startOffset - i));
      cells.push(d);
    }
    for (let i = 1; i <= daysInMonth; i += 1) {
      cells.push(new Date(first.getFullYear(), first.getMonth(), i));
    }
    while (cells.length % 7 !== 0) {
      const last = cells[cells.length - 1];
      const d = new Date(last);
      d.setDate(last.getDate() + 1);
      cells.push(d);
    }
    return cells;
  }, [monthOffset]);

  const monthTitle = `${monthDays[7]?.getFullYear() ?? new Date().getFullYear()} 年 ${(monthDays[7]?.getMonth() ?? 0) + 1} 月`;

  return (
    <div>
      <div className="whatsnew">
        新增：多项目 · 任务依赖 · 月历拖拽 · 权限真实生效 · AI 对话建任务 · 数据看板
      </div>
      <div className="filters">
        <div className="chips">
          {[
            { key: "all", label: "全部" },
            { key: "doing", label: "进行中" },
            { key: "overdue", label: "已逾期" },
          ].map((chip) => (
            <button
              key={chip.key}
              className={`chip ${statusFilter === chip.key ? "active" : ""}`}
              onClick={() => setStatusFilter(chip.key as typeof statusFilter)}
            >
              {chip.label}
            </button>
          ))}
        </div>
        <input
          className="search"
          placeholder="🔍 搜索任务标题…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <select className="fselect" value={prio} onChange={(e) => setPrio(e.target.value as typeof prio)}>
          <option value="all">全部优先级</option>
          <option value="P0">P0 高</option>
          <option value="P1">P1 中</option>
          <option value="P2">P2 低</option>
        </select>
        <div className="viewtoggle">
          {[
            { key: "board", label: "看板", icon: <LayoutGrid size={14} /> },
            { key: "list", label: "列表", icon: <List size={14} /> },
            { key: "week", label: "周历", icon: <CalendarDays size={14} /> },
            { key: "month", label: "月历", icon: <CalendarRange size={14} /> },
          ].map((v) => (
            <button
              key={v.key}
              className={`vbtn ${view === v.key ? "active" : ""}`}
              onClick={() => setView(v.key as BoardView)}
            >
              {v.icon} {v.label}
            </button>
          ))}
        </div>
      </div>

      {view === "board" && (
        <div className="kanban">
          {(["TODO", "DOING", "DONE"] as TaskStatus[]).map((status) => {
            const group = tasks.filter((t) => t.status === status);
            return (
              <div
                key={status}
                className="col"
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => dropStatus(status)}
              >
                <div className="col-head">
                  <div className="t">
                    <span className="dot" style={{ background: status === "DONE" ? "var(--success)" : status === "DOING" ? "var(--primary)" : "var(--muted)" }} />
                    {STATUS_TEXT[status]}
                  </div>
                  <span className="count">{group.length}</span>
                </div>
                {group.length === 0 ? (
                  <div className="col-empty">暂无任务</div>
                ) : (
                  group.map((task) => (
                    <TaskCard key={task.id} task={task} onOpen={onOpenTask} onDragStart={startDrag} />
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}

      {view === "list" && (
        <div className="list-view">
          <div className="lv-row head">
            <div>任务</div>
            <div>状态</div>
            <div>优先级</div>
            <div>负责人</div>
            <div>截止</div>
          </div>
          {tasks.length === 0 && <div className="lv-row"><div style={{ gridColumn: "1 / -1", textAlign: "center", color: "var(--muted)" }}>暂无匹配任务</div></div>}
          {tasks.map((task) => (
            <div key={task.id} className="lv-row clickable" onClick={() => onOpenTask(task.id)}>
              <div className="lv-title">{task.title}</div>
              <div>{STATUS_TEXT[task.status]}</div>
              <div><span className={`tag ${PRIORITY_CLASS[task.priority]}`}>{PRIORITY_TEXT[task.priority]}</span></div>
              <div>{task.owner?.name ?? "未分配"}</div>
              <div className={isOverdue(task) ? "due overdue" : ""}>{fmtDate(task.dueDate)}</div>
            </div>
          ))}
        </div>
      )}

      {view === "week" && (
        <div className="cal">
          {weekDays.map((day) => {
            const key = toDateStr(day);
            const list = tasks.filter((t) => t.dueDate && toDateStr(new Date(t.dueDate)) === key);
            return (
              <div
                key={key}
                className="cal-col"
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => dropDay(key)}
              >
                <div className={`cal-day ${isToday(day) ? "today" : ""}`}>
                  <span>周{["一", "二", "三", "四", "五", "六", "日"][day.getDay() === 0 ? 6 : day.getDay() - 1]}</span>
                  <span>{String(day.getMonth() + 1).padStart(2, "0")}-{String(day.getDate()).padStart(2, "0")}</span>
                </div>
                {list.length === 0 ? <div className="col-empty">—</div> : list.map((task) => (
                  <div key={task.id} className="cal-card" onClick={() => onOpenTask(task.id)}>
                    <b>{task.title}</b>
                    <div><span className={`tag ${PRIORITY_CLASS[task.priority]}`}>{PRIORITY_TEXT[task.priority]}</span></div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {view === "month" && (
        <div>
          <div className="row-between" style={{ marginBottom: 12 }}>
            <h3>{monthTitle}</h3>
            <div className="actions">
              <button className="btn btn-ghost btn-sm" onClick={() => setMonthOffset(monthOffset - 1)}>上月</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setMonthOffset(0)}>本月</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setMonthOffset(monthOffset + 1)}>下月</button>
            </div>
          </div>
          <div className="cal-month">
            <div className="month-grid">
              {["周一", "周二", "周三", "周四", "周五", "周六", "周日"].map((d) => (
                <div key={d} className="month-head">{d}</div>
              ))}
              {monthDays.map((day) => {
                const key = toDateStr(day);
                const inMonth = day.getMonth() === (new Date().getMonth() + monthOffset + 12) % 12;
                const list = tasks.filter((t) => t.dueDate && toDateStr(new Date(t.dueDate)) === key);
                return (
                  <div
                    key={key}
                    className={`month-cell ${inMonth ? "" : "muted"} ${isToday(day) ? "today" : ""}`}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => dropDay(key)}
                  >
                    <div className="month-day">{day.getDate()}</div>
                    {list.slice(0, 3).map((task) => (
                      <div key={task.id} className="month-task" onClick={() => onOpenTask(task.id)}>
                        {task.title}
                      </div>
                    ))}
                    {list.length > 3 && <div className="muted" style={{ fontSize: 11 }}>+{list.length - 3} 项</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TaskCard({
  task,
  onOpen,
  onDragStart,
}: {
  task: Task;
  onOpen: (id: string) => void;
  onDragStart: (id: string) => void;
}) {
  const overdue = isOverdue(task);
  return (
    <div
      className="task-card"
      draggable
      onDragStart={() => onDragStart(task.id)}
      onClick={() => onOpen(task.id)}
    >
      <div className="tc-title">{task.title}</div>
      <div><span className={`tag ${PRIORITY_CLASS[task.priority]}`}>{PRIORITY_TEXT[task.priority]}</span></div>
      <div className="tc-meta">
        <div className="tc-foot">
          <span className="avatar" style={{ width: 22, height: 22, fontSize: 10, background: task.owner?.color ?? "#9CA3AF" }}>
            {task.owner ? task.owner.name.charAt(0) : "?"}
          </span>
          {task.owner?.name ?? "未分配"}
        </div>
        <div className={`tc-foot due ${overdue ? "overdue" : ""}`}>📅 {fmtDate(task.dueDate)}</div>
      </div>
      {(task.dependencies.length > 0 || task.subtasks.some((s) => !s.done)) && (
        <div className="tc-deps">
          {task.dependencies.length > 0 && <span className="dependency-chip">依赖 {task.dependencies.length}</span>}
          {task.subtasks.some((s) => !s.done) && (
            <span className="dependency-chip">{task.subtasks.filter((s) => s.done).length}/{task.subtasks.length} 子任务</span>
          )}
        </div>
      )}
    </div>
  );
}

function toDateStr(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function isToday(d: Date) {
  const now = new Date();
  return toDateStr(d) === toDateStr(now);
}

