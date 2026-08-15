"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import type { ActivityItem, Project, Role } from "@/lib/types";
import { deleteJson, patchJson, postJson, timeAgo } from "@/lib/client-utils";

type Props = {
  project: Project;
  currentUserId: string;
  activities: ActivityItem[];
  onChanged: () => void;
  onToast: (msg: string) => void;
};

export function TeamView({ project, currentUserId, activities, onChanged, onToast }: Props) {
  const isOwner = project.role === "OWNER";
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("MEMBER");
  const [loading, setLoading] = useState(false);

  const projectActivities = activities.filter((a) => a.projectId === project.id).slice(0, 10);

  async function changeRole(memberId: string, nextRole: Role) {
    try {
      await patchJson(`/api/members/${memberId}`, { role: nextRole });
      await onChanged();
      onToast("角色已更新");
    } catch (e) {
      onToast(e instanceof Error ? e.message : "更新失败");
    }
  }

  async function removeMember(memberId: string) {
    if (!window.confirm("确定移除该成员吗？")) return;
    try {
      await deleteJson(`/api/members/${memberId}`);
      await onChanged();
      onToast("成员已移除");
    } catch (e) {
      onToast(e instanceof Error ? e.message : "移除失败");
    }
  }

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      await postJson("/api/members", { projectId: project.id, email, role });
      setEmail("");
      setInviteOpen(false);
      await onChanged();
      onToast("邀请已发送（新成员默认密码 welcome123）");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "邀请失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="team-layout">
      <div>
        <div className="card team-card">
          <div className="row-between" style={{ marginBottom: 12 }}>
            <h3 style={{ fontSize: 16 }}>团队成员</h3>
            {isOwner && (
              <button className="btn btn-primary btn-sm" onClick={() => setInviteOpen(true)}>
                <UserPlus size={15} /> 邀请成员
              </button>
            )}
          </div>
          {project.members.map((member) => (
            <div className="member" key={member.id}>
              <span className="avatar" style={{ background: member.color, width: 34, height: 34, fontSize: 12 }}>
                {member.name.charAt(0)}
              </span>
              <div>
                <div className="m-name">
                  {member.name}
                  {member.userId === currentUserId && <span className="muted" style={{ marginLeft: 6 }}>（你）</span>}
                </div>
                <div className="m-email">{member.email}</div>
              </div>
              <div className="m-role">
                <select
                  value={member.role}
                  disabled={!isOwner}
                  onChange={(e) => changeRole(member.id, e.target.value as Role)}
                >
                  <option value="OWNER">Owner</option>
                  <option value="MEMBER">Member</option>
                </select>
              </div>
              <div className="remove-wrap">
                <button
                  className="btn btn-ghost btn-sm"
                  disabled={!isOwner}
                  onClick={() => removeMember(member.id)}
                >
                  移除
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="card team-card" style={{ marginTop: 14 }}>
          <h3 style={{ fontSize: 16, marginBottom: 10 }}>最近活动</h3>
          {projectActivities.length === 0 ? (
            <div className="empty-note">暂无活动记录</div>
          ) : (
            <div className="activity-list">
              {projectActivities.map((activity) => (
                <div className="act-item" key={activity.id}>
                  <span
                    className="avatar"
                    style={{ background: activity.actor.color, width: 28, height: 28, fontSize: 11 }}
                  >
                    {activity.actor.name.charAt(0)}
                  </span>
                  <div className="act-body">
                    <b>{activity.actor.name}</b> {activity.message}
                    <div className="act-time">{timeAgo(activity.createdAt)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card team-card">
        <h3 style={{ fontSize: 16, marginBottom: 10 }}>权限说明</h3>
        <div className="perm-list">
          <div><span className="ok">✓</span> Owner 可管理成员与项目</div>
          <div><span className="ok">✓</span> Owner 可删除任务</div>
          <div><span className="ok">✓</span> Member 可创建/编辑任务</div>
          <div><span className="ok">✓</span> Member 可评论与勾选子任务</div>
          <div><span className="no">✗</span> Member 不可删除任务</div>
          <div><span className="no">✗</span> Member 不可邀请或移除成员</div>
        </div>
        <div className="identity-switch">
          <span className="tag tag-status">当前身份：{isOwner ? "Owner" : "Member"}</span>
        </div>
      </div>

      {inviteOpen && (
        <div className="overlay show" onClick={() => setInviteOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>邀请成员</h3>
              <button className="x-btn" onClick={() => setInviteOpen(false)}>×</button>
            </div>
            <form onSubmit={invite}>
              <div className="modal-body">
                <div className="field">
                  <label htmlFor="invite-email">成员邮箱</label>
                  <input
                    id="invite-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="member@team.com"
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="invite-role">角色</label>
                  <select id="invite-role" value={role} onChange={(e) => setRole(e.target.value as Role)}>
                    <option value="MEMBER">Member</option>
                    <option value="OWNER">Owner</option>
                  </select>
                </div>
                <div className="login-hint">新成员默认密码为 welcome123，登录后可修改。</div>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-ghost" onClick={() => setInviteOpen(false)}>取消</button>
                <button type="submit" className="btn btn-primary" disabled={loading || !email.trim()}>
                  {loading ? "邀请中…" : "发送邀请"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

