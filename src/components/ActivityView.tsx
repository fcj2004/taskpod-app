"use client";

import type { ActivityItem, Project } from "@/lib/types";
import { timeAgo } from "@/lib/client-utils";

type Props = {
  activities: ActivityItem[];
  projects: Project[];
  onOpenTask: (taskId: string, projectId: string) => void;
};

export function ActivityView({ activities, projects, onOpenTask }: Props) {
  const projectName = (id: string | null) =>
    projects.find((p) => p.id === id)?.name ?? "任务舱";

  return (
    <div className="activity-list">
      <div className="whatsnew">记录项目内所有关键操作，包含任务、评论、成员与权限变更。</div>
      {activities.length === 0 ? (
        <div className="card" style={{ padding: 30, textAlign: "center", color: "var(--muted)" }}>
          暂无活动记录
        </div>
      ) : (
        activities.map((activity) => (
          <div
            key={activity.id}
            className="act-item"
            style={{ cursor: activity.taskId ? "pointer" : "default" }}
            onClick={() => {
              if (activity.taskId && activity.projectId) {
                onOpenTask(activity.taskId, activity.projectId);
              }
            }}
          >
            <span
              className="avatar"
              style={{ background: activity.actor.color, width: 28, height: 28, fontSize: 11 }}
            >
              {activity.actor.name.charAt(0)}
            </span>
            <div className="act-body">
              <b>{activity.actor.name}</b> {activity.message}
              <div className="act-time">
                {projectName(activity.projectId)} · {timeAgo(activity.createdAt)}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

