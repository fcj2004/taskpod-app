# TaskPod 全栈重构设计文档

日期：2026-08-15

## 背景

原 TaskPod 是一个 WorkBuddy 托管的单文件高保真原型，功能完整但无后端：数据仅存在于浏览器内存，刷新即丢失，也无法多人共享。用户确认采用全栈重构方案，并保留原有视觉风格与全部演示功能。

## 技术选型

- Next.js 16 + TypeScript + App Router
- Prisma ORM + SQLite（开发阶段零安装，生产可切换 PostgreSQL）
- NextAuth v5（邮箱 + 密码，JWT 会话）
- SWR 数据拉取与变更后刷新
- lucide-react 图标
- 原生 CSS 变量实现设计系统与暗色模式

## 数据模型

- User：用户账号，含密码哈希、显示名、头像色
- Project：项目，Owner 关联
- ProjectMember：项目成员及角色（OWNER / MEMBER）
- Task：任务，含状态、优先级、负责人、截止日、描述、排序
- Subtask：任务子任务，可勾选
- Comment：任务评论
- TaskDependency：任务依赖关系
- Activity：项目/任务操作记录
- Notification：站内通知，支持已读状态与任务跳转

## 功能范围

1. 登录/注册、演示账号一键登录、会话保护
2. 多项目新建与切换、成员邀请与角色管理
3. 看板/列表/周历/月历，拖拽改状态与改期
4. 任务详情：描述、子任务、评论、依赖、活动记录
5. 数据看板：统计卡片、趋势、优先级分布、成员负载
6. AI 助手：对话建任务/查任务、周报生成、优先级建议
7. 通知已读/未读并跳转、全局搜索 Ctrl+K
8. 真实权限：Owner 可管理成员与项目；Member 可创建/编辑任务与评论，不可删除任务
9. 导出 JSON/Markdown、暗色模式、移动端适配、重置演示数据

## 权限规则

- Owner：创建/删除项目、邀请/移除成员、修改角色、删除任务
- Member：创建/编辑任务、拖拽状态、评论、勾选子任务
- 非项目成员：无项目访问权

## API 设计

- POST /api/auth/register：注册
- GET /api/bootstrap：当前用户完整工作区数据
- POST /api/projects：新建项目
- POST /api/tasks：创建任务
- PATCH /api/tasks/[id]：更新任务（含状态、字段、负责人、截止日）
- DELETE /api/tasks/[id]：删除任务（Owner）
- POST /api/tasks/[id]/subtasks：新增子任务
- PATCH /api/tasks/[id]/subtasks/[subId]：勾选子任务
- POST /api/tasks/[id]/comments：发表评论
- POST/DELETE /api/tasks/[id]/dependencies：管理依赖
- POST /api/members：邀请成员
- PATCH/DELETE /api/members/[id]：改角色/移除
- GET/PATCH /api/notifications：通知列表与已读
- GET /api/export?format=json|md：导出
- POST /api/ai/chat：AI 对话（模拟）
- POST /api/reset：重置演示数据

## 非目标

- 不做真实邮件发送、文件上传、实时 WebSocket 协作；通知与同步采用轮询/操作后刷新。
- 不接真实 LLM API；AI 接口保留替换点。

