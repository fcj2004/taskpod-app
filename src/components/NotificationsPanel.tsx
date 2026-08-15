"use client";

import type { NotificationItem } from "@/lib/types";
import { timeAgo } from "@/lib/client-utils";

type Props = {
  items: NotificationItem[];
  onClose: () => void;
  onOpenTask: (taskId: string | null) => void;
  onReadAll: () => Promise<void>;
  onChanged: () => void;
  onToast: (msg: string) => void;
};

export function NotificationsPanel({
  items,
  onClose,
  onOpenTask,
  onReadAll,
  onChanged,
  onToast,
}: Props) {
  async function open(item: NotificationItem) {
    if (!item.read) {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [item.id] }),
      });
      await onChanged();
    }
    onOpenTask(item.taskId);
  }

  return (
    <div className="notif-panel">
      <div className="nh">
        <span>通知</span>
        <button
          className="btn btn-ghost btn-sm"
          onClick={async () => {
            await onReadAll();
            onToast("已全部标记为已读");
          }}
        >
          全部已读
        </button>
      </div>
      {items.length === 0 ? (
        <div className="notif-item">暂无新通知</div>
      ) : (
        items.map((item) => (
          <div
            key={item.id}
            className={`notif-item ${item.read ? "" : "unread"}`}
            onClick={() => open(item)}
          >
            {item.title}
            {item.body && <div className="muted" style={{ marginTop: 4, fontSize: 12 }}>{item.body}</div>}
            <div className="nt">{timeAgo(item.createdAt)}</div>
          </div>
        ))
      )}
    </div>
  );
}

