"use client";

import { useState } from "react";
import { Send, Sparkles } from "lucide-react";
import type { Project } from "@/lib/types";
import { postJson } from "@/lib/client-utils";

type Props = {
  project: Project;
  onChanged: () => void;
  onToast: (msg: string) => void;
};

type ChatMessage = {
  role: "user" | "bot";
  text: string;
};

const QUICK_PROMPTS = [
  "生成周报",
  "优先级建议",
  "查任务",
  "创建任务：AI 对话演示 给 林晚 P1 8月25日",
];

export function AiView({ project, onChanged, onToast }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "bot",
      text: "你好，我是任务舱 AI 助手。我可以帮你创建任务、查询任务、生成周报和给出优先级建议。",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function send(text?: string) {
    const message = (text ?? input).trim();
    if (!message || loading) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: message }]);
    setLoading(true);
    try {
      const data = await postJson("/api/ai/chat", {
        message,
        projectId: project.id,
      });
      setMessages((prev) => [...prev, { role: "bot", text: data.text }]);
      onChanged();
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: e instanceof Error ? e.message : "请求失败，请重试。" },
      ]);
      onToast(e instanceof Error ? e.message : "请求失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ai-grid" style={{ gridTemplateColumns: "1fr", maxWidth: 1080 }}>
      <div className="card chat-card">
        <div className="modal-head">
          <h3><Sparkles size={16} /> AI 助手 · {project.name}</h3>
        </div>
        <div className="chat-messages">
          {messages.map((m, i) => (
            <div key={i} className={`chat-bubble ${m.role}`}>{m.text}</div>
          ))}
          {loading && <div className="chat-bubble bot"><span className="spinner" /> 正在思考…</div>}
        </div>
        <div className="chat-quick">
          {QUICK_PROMPTS.map((p) => (
            <button key={p} className="btn btn-ghost btn-sm" onClick={() => send(p)} disabled={loading}>
              {p}
            </button>
          ))}
        </div>
        <div className="chat-input">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") send();
            }}
            placeholder="输入：创建任务：优化结算页 给 林晚 P1 8月25日"
          />
          <button className="btn btn-primary" onClick={() => send()} disabled={loading || !input.trim()}>
            <Send size={15} /> 发送
          </button>
        </div>
      </div>
    </div>
  );
}

