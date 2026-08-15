# 任务舱 TaskPod · 全栈增强版

基于原 WorkBuddy 高保真原型重构的任务协作工具，使用 Next.js + Prisma + SQLite，数据真实入库，支持多人账号与权限。

## 功能

- 邮箱密码登录、注册、演示账号一键登录
- 多项目新建/删除与切换、成员邀请、Owner/Member 权限
- 看板/列表/周历/月历，拖拽改状态与改期
- 任务详情：描述、子任务、评论、依赖、活动记录
- 数据看板：统计卡片、状态/优先级分布、成员负载、最近 7 天趋势
- AI 助手：自然语言创建/查询任务、周报、优先级建议、风险扫描、AI 对话
- 动态：跨项目操作记录与任务跳转
- 通知已读/未读并跳转、`Ctrl+K` 全局搜索
- 导出 Markdown 周报 / JSON、暗色模式、重置演示数据

## 本地运行

```bash
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

打开 http://localhost:3000 即可。

## 演示账号

所有演示账号密码均为 `demo1234`：

- 林晚（Owner）：linwan@taskpod.dev
- 赵敏（Member）：zhaomin@taskpod.dev
- 钱昱（Member）：qianyu@taskpod.dev

## 数据库

开发环境使用 SQLite，文件位于 `prisma/dev.db`。切换到 PostgreSQL 时：

1. 修改 `prisma/schema.prisma` 的 `provider = "postgresql"`。
2. 在 `.env` 中设置 PostgreSQL 连接串。
3. 重新执行 `npm run db:migrate`。

## 目录

- `prisma/`：数据模型、迁移与种子数据
- `src/app/api/`：认证、项目、任务、成员、通知、导出、AI 等 API
- `src/components/`：前端界面
- `src/lib/`：认证、权限、AI 解析与公共工具
