"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

type Mode = "login" | "register";

const DEMO_ACCOUNTS = [
  { name: "林晚 · Owner", email: "linwan@taskpod.dev" },
  { name: "赵敏 · Member", email: "zhaomin@taskpod.dev" },
  { name: "钱昱 · Member", email: "qianyu@taskpod.dev" },
];

export function LoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function doLogin(loginEmail: string, loginPassword: string) {
    setError("");
    setLoading(true);
    const result = await signIn("credentials", {
      email: loginEmail,
      password: loginPassword,
      redirect: false,
    });
    setLoading(false);
    if (result?.error) {
      setError("邮箱或密码不正确");
      return;
    }
    router.push("/");
    router.refresh();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (mode === "login") {
      await doLogin(email, password);
      return;
    }
    setError("");
    setLoading(true);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json().catch(() => null);
    setLoading(false);
    if (!res.ok) {
      setError(data?.error ?? "注册失败");
      return;
    }
    await doLogin(email, password);
  }

  return (
    <main className="login-page">
      <div className="card login-card">
        <div className="logo">舱</div>
        <h1>{mode === "login" ? "登录任务舱" : "创建账号"}</h1>
        <p>中小团队的轻量任务协作工具</p>
        <form onSubmit={handleSubmit}>
          {mode === "register" && (
            <div className="field" id="f-name">
              <label htmlFor="name">姓名</label>
              <input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="你的姓名"
                required
              />
            </div>
          )}
          <div className="field" id="f-email">
            <label htmlFor="email">邮箱</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@team.com"
              required
            />
          </div>
          <div className="field" id="f-pass">
            <label htmlFor="password">密码</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={mode === "register" ? 6 : undefined}
            />
          </div>
          {error && <div className="form-error">{error}</div>}
          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? "处理中…" : mode === "login" ? "登录" : "注册并登录"}
          </button>
        </form>
        <div className="demo-accounts">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              className="btn btn-ghost btn-sm"
              onClick={() => doLogin(account.email, "demo1234")}
              disabled={loading}
            >
              使用 {account.name} 体验
            </button>
          ))}
        </div>
        <div className="login-hint">演示环境：演示账号密码均为 demo1234</div>
        <div className="form-switch">
          {mode === "login" ? "没有账号？" : "已有账号？"}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setError("");
            }}
          >
            {mode === "login" ? "立即注册" : "去登录"}
          </button>
        </div>
      </div>
    </main>
  );
}

