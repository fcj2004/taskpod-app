"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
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
  "风险扫描",
  "查任务",
  "创建任务：AI 对话演示 给 林晚 P1 8月25日",
];

export function AiView({ project, onChanged, onToast }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "bot",
      text: "你好，我是任务舱 AI。可以让我：\n· 创建任务，例如：创建任务“移动端走查” P1 负责人 林晚\n· 查看逾期任务\n· 生成周报\n· 分析项目风险",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [weekOut, setWeekOut] = useState("");
  const [prioOut, setPrioOut] = useState("");
  const [riskOut, setRiskOut] = useState("");
  const [cardLoading, setCardLoading] = useState("");

  async function runCard(kind: "week" | "prio" | "risk", prompt: string) {
    setCardLoading(kind);
    try {
      const data = await postJson("/api/ai/chat", { message: prompt, projectId: project.id });
      if (kind === "week") setWeekOut(data.text);
      if (kind === "prio") setPrioOut(data.text);
      if (kind === "risk") setRiskOut(data.text);
      onChanged();
    } catch (e) {
      onToast(e instanceof Error ? e.message : "请求失败");
    } finally {
      setCardLoading("");
    }
  }

  async function send(text?: string) {
    const message = (text ?? input).trim();
    if (!message || loading) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: message }]);
    setLoading(true);
    try {
      const data = await postJson("/api/ai/chat", { message, projectId: project.id });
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
    <div className="ai-layout">
      <div className="ai-grid">
        <div className="ai-card">
          <div className="card">
            <h3>✦ 周报自动生成</h3>
            <p>聚合本周任务进展、阻塞与风险，一键生成可发送的周报。</p>
            <button
              className="btn btn-soft btn-sm"
              onClick={() => runCard("week", "生成周报")}
              disabled={cardLoading === "week"}
            >
              {cardLoading === "week" ? <span className="spinner" /> : "⚡"} 生成本周周报
            </button>
            {weekOut && <div className="ai-output show">{weekOut}</div>}
          </div>
        </div>
        <div className="ai-card">
          <div className="card">
            <h3>✦ 优先级智能建议</h3>
            <p>结合截止日、依赖与团队负载，给出任务优先级排序建议。</p>
            <button
              className="btn btn-soft btn-sm"
              onClick={() => runCard("prio", "优先级建议")}
              disabled={cardLoading === "prio"}
            >
              {cardLoading === "prio" ? <span className="spinner" /> : "⚡"} 获取优先级建议
            </button>
            {prioOut && <div className="ai-output show">{prioOut}</div>}
          </div>
        </div>
        <div className="ai-card">
          <div className="card">
            <h3>⚠ 风险扫描</h3>
            <p>自动识别逾期、依赖未闭合与成员过载风险。</p>
            <button
              className="btn btn-soft btn-sm"
              onClick={() => runCard("risk", "风险扫描")}
              disabled={cardLoading === "risk"}
            >
              {cardLoading === "risk" ? <span className="spinner" /> : "⚡"} 扫描项目风险
            </button>
            {riskOut && <div className="ai-output show">{riskOut}</div>}
          </div>
        </div>
      </div>

      <div className="chat-panel">
        <div className="chat-head">
          <Sparkles size={15} /> AI 对话 · {project.name}
        </div>
        <div className="chat-body">
          {messages.map((m, i) => (
            <div key={i} className={`chat-msg ${m.role}`}>{m.text}</div>
          ))}
          {loading && <div className="chat-msg bot"><span className="spinner" /> 正在思考…</div>}
        </div>
        <div className="chat-quick">
          {QUICK_PROMPTS.map((p) => (
            <button key={p} className="quick-chip" onClick={() => send(p)} disabled={loading}>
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
            placeholder="例如：创建任务“移动端走查” P1"
          />
          <button className="btn btn-primary btn-sm" onClick={() => send()} disabled={loading || !input.trim()}>
            发送
          </button>
        </div>
      </div>
    </div>
  );
}

