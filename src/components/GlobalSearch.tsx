"use client";

import { useMemo, useState } from "react";
import type { Project, Task } from "@/lib/types";
import { PRIORITY_CLASS, PRIORITY_TEXT, STATUS_TEXT } from "@/lib/client-utils";

type Props = {
  projects: Project[];
  onClose: () => void;
  onOpenTask: (taskId: string, projectId: string) => void;
  onSwitchProject: (projectId: string) => void;
};

export function GlobalSearch({ projects, onClose, onOpenTask, onSwitchProject }: Props) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!q) return { tasks: [], projects: [], members: [] };
    const tasks: { task: Task; project: Project }[] = [];
    const projectHits: Project[] = [];
    const members: { project: Project; name: string; color: string }[] = [];
    projects.forEach((project) => {
      if (project.name.toLowerCase().includes(q)) projectHits.push(project);
      project.members.forEach((m) => {
        if (m.name.toLowerCase().includes(q)) {
          members.push({ project, name: m.name, color: m.color });
        }
      });
      project.tasks.forEach((task) => {
        if (task.title.toLowerCase().includes(q) || task.description.toLowerCase().includes(q)) {
          tasks.push({ task, project });
        }
      });
    });
    return { tasks, projects: projectHits, members };
  }, [projects, q]);

  return (
    <div className="search-overlay" onClick={onClose}>
      <div className="search-modal" onClick={(e) => e.stopPropagation()}>
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜索任务、项目、成员…（Esc 关闭）"
        />
        <div className="search-results">
          {!q && <div className="search-empty">输入关键词开始搜索</div>}
          {q && results.tasks.length === 0 && results.projects.length === 0 && results.members.length === 0 && (
            <div className="search-empty">没有找到匹配结果</div>
          )}
          {results.projects.map((p) => (
            <div key={p.id} className="search-result" onClick={() => onSwitchProject(p.id)}>
              <span className="proj-dot" style={{ background: p.color, width: 10, height: 10, borderRadius: 3 }} />
              <div>{p.name}</div>
              <div className="meta">项目</div>
            </div>
          ))}
          {results.tasks.map(({ task, project }) => (
            <div key={task.id} className="search-result" onClick={() => onOpenTask(task.id, project.id)}>
              <div>
                {task.title}
                <span className="muted" style={{ marginLeft: 8, fontSize: 12 }}>{project.name} · {STATUS_TEXT[task.status]}</span>
              </div>
              <span className={`tag ${PRIORITY_CLASS[task.priority]}`}>{PRIORITY_TEXT[task.priority]}</span>
              <div className="meta">任务</div>
            </div>
          ))}
          {results.members.map((m, i) => (
            <div key={`${m.name}-${i}`} className="search-result" onClick={() => onSwitchProject(m.project.id)}>
              <span className="avatar" style={{ background: m.color, width: 26, height: 26, fontSize: 11 }}>{m.name.charAt(0)}</span>
              <div>{m.name}</div>
              <div className="meta">{m.project.name} · 成员</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
