"use client";

import { useState } from "react";
import {
  Check,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { ActivityItem, Project, Task } from "@/lib/types";
import {
  PRIORITY_CLASS,
  PRIORITY_TEXT,
  STATUS_TEXT,
  deleteJson,
  fmtDate,
  patchJson,
  postJson,
  timeAgo,
} from "@/lib/client-utils";

type Props = {
  task: Task;
  project: Project;
  currentUserId: string;
  activities: ActivityItem[];
  onClose: () => void;
  onChanged: () => void;
  onToast: (msg: string) => void;
  onEdit: () => void;
};

export function TaskDetailModal({
  task,
  project,
  activities,
  onClose,
  onChanged,
  onToast,
  onEdit,
}: Props) {
  const isOwner = project.role === "OWNER";
  const [desc, setDesc] = useState(task.description);
  const [editingDesc, setEditingDesc] = useState(false);
  const [newSubtask, setNewSubtask] = useState("");
  const [comment, setComment] = useState("");
  const [depTaskId, setDepTaskId] = useState("");
  const [loading, setLoading] = useState(false);

  const taskActivities = activities.filter((a) => a.taskId === task.id).slice(0, 12);
  const dependOptions = project.tasks.filter(
    (t) => t.id !== task.id && !task.dependencies.some((d) => d.taskId === t.id),
  );

  async function run(action: () => Promise<void>, successMsg: string) {
    setLoading(true);
    try {
      await action();
      await onChanged();
      onToast(successMsg);
    } catch (e) {
      onToast(e instanceof Error ? e.message : "操作失败");
    } finally {
      setLoading(false);
    }
  }

  async function saveDesc() {
    await run(
      () => patchJson(`/api/tasks/${task.id}`, { description: desc }),
      "描述已保存",
    );
    setEditingDesc(false);
  }

  async function toggleSubtask(subId: string, done: boolean) {
    await run(
      () => patchJson(`/api/tasks/${task.id}/subtasks/${subId}`, { done }),
      done ? "子任务已完成" : "子任务已恢复",
    );
  }

  async function addSubtask(e: React.FormEvent) {
    e.preventDefault();
    if (!newSubtask.trim()) return;
    await run(
      () => postJson(`/api/tasks/${task.id}/subtasks`, { title: newSubtask.trim() }),
      "子任务已添加",
    );
    setNewSubtask("");
  }

  async function addComment(e: React.FormEvent) {
    e.preventDefault();
    if (!comment.trim()) return;
    await run(
      () => postJson(`/api/tasks/${task.id}/comments`, { text: comment.trim() }),
      "评论已发送",
    );
    setComment("");
  }

  async function addDependency() {
    if (!depTaskId) return;
    await run(
      () => postJson(`/api/tasks/${task.id}/dependencies`, { dependsOnId: depTaskId }),
      "依赖已添加",
    );
    setDepTaskId("");
  }

  async function removeDependency(dependsOnId: string) {
    await run(
      () => deleteJson(`/api/tasks/${task.id}/dependencies`, { dependsOnId }),
      "依赖已移除",
    );
  }

  async function markDone() {
    await run(
      () => patchJson(`/api/tasks/${task.id}`, { status: "DONE" }),
      "已标记为完成",
    );
  }

  async function deleteTask() {
    if (!isOwner) {
      onToast("仅 Owner 可删除任务");
      return;
    }
    if (!window.confirm(`确定删除任务「${task.title}」吗？`)) return;
    await run(() => deleteJson(`/api/tasks/${task.id}`), "任务已删除");
    onClose();
  }

  return (
    <div className="overlay show" onClick={onClose}>
      <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>任务详情</h3>
          <button className="x-btn" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">
          <div className="modal-detail-grid">
            <div>
              <div className="detail-title">{task.title}</div>
              <div className="detail-meta">
                <span className={`tag ${PRIORITY_CLASS[task.priority]}`}>{PRIORITY_TEXT[task.priority]}</span>
                <span className="tag tag-status">{STATUS_TEXT[task.status]}</span>
                <span className="tag tag-status">模块：增长</span>
                {task.dueDate && (
                  <span className={`tag tag-status ${task.status !== "DONE" && new Date(task.dueDate) < new Date() ? "tag-p0" : ""}`}>
                    截止 {fmtDate(task.dueDate)}
                  </span>
                )}
              </div>

              <div className="section-h">描述</div>
              {editingDesc ? (
                <div>
                  <textarea
                    style={{ width: "100%", padding: 10, border: "1px solid var(--border-strong)", borderRadius: 8, background: "var(--surface)", color: "var(--text)", fontFamily: "inherit" }}
                    rows={5}
                    value={desc}
                    onChange={(e) => setDesc(e.target.value)}
                  />
                  <div className="row-between" style={{ marginTop: 8 }}>
                    <span />
                    <div className="actions">
                      <button className="btn btn-ghost btn-sm" onClick={() => { setDesc(task.description); setEditingDesc(false); }}>取消</button>
                      <button className="btn btn-primary btn-sm" onClick={saveDesc} disabled={loading}>保存</button>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="detail-desc" onClick={() => setEditingDesc(true)} style={{ cursor: "text" }}>
                  {task.description || <span className="muted">暂无描述，点击添加</span>}
                </p>
              )}

              <div className="section-h">子任务</div>
              <form onSubmit={addSubtask} className="cmt-input">
                <input
                  value={newSubtask}
                  onChange={(e) => setNewSubtask(e.target.value)}
                  placeholder="添加子任务，回车保存"
                />
                <button type="submit" className="btn btn-soft btn-sm" disabled={!newSubtask.trim() || loading}>
                  <Plus size={15} /> 添加
                </button>
              </form>
              <div style={{ marginTop: 10 }}>
                {task.subtasks.length === 0 ? (
                  <div className="col-empty">暂无子任务</div>
                ) : (
                  task.subtasks.map((s) => (
                    <label key={s.id} className={`subtask ${s.done ? "done" : ""}`}>
                      <input
                        type="checkbox"
                        checked={s.done}
                        onChange={(e) => toggleSubtask(s.id, e.target.checked)}
                      />
                      {s.title}
                    </label>
                  ))
                )}
              </div>

              <div className="section-h">依赖</div>
              <div style={{ display: "grid", gap: 8, marginBottom: 8 }}>
                {task.dependencies.length === 0 && <div className="col-empty">没有前置依赖</div>}
                {task.dependencies.map((d) => (
                  <div className="activity-item" key={d.id}>
                    <div>🔒 {d.title}</div>
                    <button className="x-btn" onClick={() => removeDependency(d.taskId)}>×</button>
                  </div>
                ))}
              </div>
              {dependOptions.length > 0 && (
                <div className="cmt-input">
                  <select className="fselect" style={{ flex: 1 }} value={depTaskId} onChange={(e) => setDepTaskId(e.target.value)}>
                    <option value="">选择依赖任务</option>
                    {dependOptions.map((t) => (
                      <option key={t.id} value={t.id}>{t.title}</option>
                    ))}
                  </select>
                  <button className="btn btn-soft btn-sm" onClick={addDependency} disabled={!depTaskId || loading}>添加</button>
                </div>
              )}

              <div className="section-h">讨论</div>
              <div style={{ marginBottom: 12 }}>
                {task.comments.length === 0 ? (
                  <div className="col-empty">还没有讨论，来发表第一条吧。</div>
                ) : (
                  task.comments.map((c) => (
                    <div className="comment" key={c.id}>
                      <span className="avatar" style={{ background: c.author.color }}>{c.author.name.charAt(0)}</span>
                      <div className="body">
                        <div className="nm">{c.author.name}</div>
                        {c.text}
                        <div className="nt" style={{ color: "var(--muted)", fontSize: 11, marginTop: 5 }}>{timeAgo(c.createdAt)}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={addComment} className="cmt-input">
                <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="输入评论，回车发送" />
                <button type="submit" className="btn btn-primary btn-sm" disabled={!comment.trim() || loading}>发送</button>
              </form>

              <div className="section-h">活动记录</div>
              {taskActivities.length === 0 ? (
                <div className="col-empty">暂无活动</div>
              ) : (
                <div className="activity-list">
                  {taskActivities.map((a) => (
                    <div className="activity-item" key={a.id}>
                      <span className="avatar" style={{ background: a.actor.color, width: 26, height: 26, fontSize: 11 }}>{a.actor.name.charAt(0)}</span>
                      <div><b>{a.actor.name}</b> {a.message}</div>
                      <div className="time">{timeAgo(a.createdAt)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="side">
              <div className="card" style={{ padding: 16 }}>
                <div className="section-h" style={{ marginTop: 0 }}>任务信息</div>
                <div className="meta-row">👤 负责人：{task.owner?.name ?? "未分配"}</div>
                <div className="meta-row">📅 截止：{fmtDate(task.dueDate)}</div>
                <div className="meta-row">📁 项目：{project.name}</div>
                <button
                  className="btn btn-primary"
                  style={{ width: "100%", justifyContent: "center", marginTop: 6 }}
                  disabled={task.status === "DONE" || loading}
                  onClick={markDone}
                >
                  <Check size={15} /> {task.status === "DONE" ? "已完成" : "标记为完成"}
                </button>
                <button className="btn btn-ghost" style={{ width: "100%", justifyContent: "center", marginTop: 8 }} onClick={onEdit}>
                  <Pencil size={15} /> 编辑任务
                </button>
                <button
                  className="btn btn-danger"
                  style={{ width: "100%", justifyContent: "center", marginTop: 8 }}
                  disabled={!isOwner}
                  onClick={deleteTask}
                >
                  <Trash2 size={15} /> {isOwner ? "删除任务" : "仅 Owner 可删除"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

