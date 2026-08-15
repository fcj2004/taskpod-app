"use client";

import { useState } from "react";
import type { Priority, Project, Task, TaskStatus } from "@/lib/types";
import { patchJson, postJson } from "@/lib/client-utils";

type Props = {
  project: Project;
  task: Task | null;
  currentUserId: string;
  onClose: () => void;
  onSaved: () => void;
  onToast: (msg: string) => void;
};

export function TaskFormModal({ project, task, currentUserId, onClose, onSaved, onToast }: Props) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [ownerId, setOwnerId] = useState(task?.owner?.id ?? currentUserId);
  const [priority, setPriority] = useState<Priority>(task?.priority ?? "P1");
  const [dueDate, setDueDate] = useState(task?.dueDate ? task.dueDate.slice(0, 10) : "");
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? "TODO");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true);
    try {
      if (task) {
        await patchJson(`/api/tasks/${task.id}`, {
          title: title.trim(),
          description,
          ownerId,
          priority,
          dueDate: dueDate || null,
          status,
        });
      } else {
        await postJson("/api/tasks", {
          projectId: project.id,
          title: title.trim(),
          description,
          ownerId,
          priority,
          dueDate: dueDate || null,
        });
      }
      onToast(task ? "任务已更新" : "任务已创建");
      onSaved();
    } catch (err) {
      onToast(err instanceof Error ? err.message : "保存失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="overlay show" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{task ? "编辑任务" : "新建任务"}</h3>
          <button className="x-btn" onClick={onClose}>×</button>
        </div>
        <form onSubmit={submit}>
          <div className="modal-body">
            <div className="field">
              <label htmlFor="task-title">任务标题 *</label>
              <input
                id="task-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例如：优化结算页转化"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="task-desc">描述</label>
              <textarea
                id="task-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder="描述任务背景、目标与验收标准"
              />
            </div>
            <div className="field">
              <label htmlFor="task-owner">负责人</label>
              <select id="task-owner" value={ownerId} onChange={(e) => setOwnerId(e.target.value)}>
                <option value="">未分配</option>
                {project.members.map((m) => (
                  <option key={m.id} value={m.userId}>{m.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="task-prio">优先级</label>
              <select id="task-prio" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
                <option value="P0">P0 高</option>
                <option value="P1">P1 中</option>
                <option value="P2">P2 低</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="task-due">截止日期</label>
              <input id="task-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
            {task && (
              <div className="field">
                <label htmlFor="task-status">状态</label>
                <select id="task-status" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
                  <option value="TODO">待办</option>
                  <option value="DOING">进行中</option>
                  <option value="DONE">已完成</option>
                </select>
              </div>
            )}
          </div>
          <div className="modal-foot">
            <button type="button" className="btn btn-ghost" onClick={onClose}>取消</button>
            <button type="submit" className="btn btn-primary" disabled={loading || !title.trim()}>
              {loading ? "保存中…" : "保存任务"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

