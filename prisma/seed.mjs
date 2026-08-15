import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  await prisma.notification.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.taskDependency.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.subtask.deleteMany();
  await prisma.task.deleteMany();
  await prisma.projectMember.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();

  const password = bcrypt.hashSync("demo1234", 10);

  const linwan = await prisma.user.create({
    data: {
      name: "林晚",
      email: "linwan@taskpod.dev",
      passwordHash: password,
      color: "#4F46E5",
    },
  });
  const zhaomin = await prisma.user.create({
    data: {
      name: "赵敏",
      email: "zhaomin@taskpod.dev",
      passwordHash: password,
      color: "#10B981",
    },
  });
  const qianyu = await prisma.user.create({
    data: {
      name: "钱昱",
      email: "qianyu@taskpod.dev",
      passwordHash: password,
      color: "#F59E0B",
    },
  });

  const product = await prisma.project.create({
    data: {
      name: "产品迭代 v2.1",
      description: "核心产品迭代：引导、规则引擎与结算体验优化",
      color: "#4F46E5",
      ownerId: linwan.id,
      members: {
        create: [
          { userId: linwan.id, role: "OWNER" },
          { userId: zhaomin.id, role: "MEMBER" },
          { userId: qianyu.id, role: "MEMBER" },
        ],
      },
    },
  });

  const growth = await prisma.project.create({
    data: {
      name: "新用户增长实验",
      description: "新用户首周留存与激活实验",
      color: "#0EA5E9",
      ownerId: linwan.id,
      members: {
        create: [
          { userId: linwan.id, role: "OWNER" },
          { userId: zhaomin.id, role: "MEMBER" },
          { userId: qianyu.id, role: "MEMBER" },
        ],
      },
    },
  });

  const taskDefs = [
    {
      projectId: product.id,
      title: "结算页转化优化",
      description: "当前结算页流失集中在支付方式选择环节，需要缩短路径并增加信任背书。",
      status: "TODO",
      priority: "P1",
      ownerId: linwan.id,
      dueDate: new Date("2026-08-25"),
      order: 1,
    },
    {
      projectId: product.id,
      title: "数据看板改版",
      description: "将团队关注的核心指标放到首屏，并支持按成员和周期筛选。",
      status: "TODO",
      priority: "P2",
      ownerId: zhaomin.id,
      dueDate: new Date("2026-09-02"),
      order: 2,
    },
    {
      projectId: product.id,
      title: "国际化多语言支持",
      description: "梳理文案资源并接入 i18n 框架，首批支持中英双语。",
      status: "TODO",
      priority: "P2",
      ownerId: qianyu.id,
      dueDate: new Date("2026-09-10"),
      order: 3,
    },
    {
      projectId: product.id,
      title: "支付渠道合规检查",
      description: "确认新增支付渠道的资质与合规材料，阻塞结算页改造发布。",
      status: "TODO",
      priority: "P0",
      ownerId: zhaomin.id,
      dueDate: new Date("2026-08-10"),
      order: 4,
    },
    {
      projectId: product.id,
      title: "优化新用户引导流程",
      description: "当前新用户首周留存仅 38%，需在 v2.1 重构引导流程，将 5 步强制引导改为按需触发。",
      status: "DOING",
      priority: "P0",
      ownerId: linwan.id,
      dueDate: new Date("2026-08-22"),
      order: 5,
      comments: [
        { authorId: zhaomin.id, text: "建议引导第 2 步加一个“跳过”入口，降低挫败感。" },
        { authorId: qianyu.id, text: "规则引擎排期要 3 天，需要提前锁资源。" },
      ],
      subtasks: [
        { title: "梳理现有引导埋点数据" },
        { title: "设计按需触发规则引擎" },
        { title: "产出 3 套情境化任务模板" },
        { title: "A/B 实验方案与指标定义" },
      ],
    },
    {
      projectId: product.id,
      title: "规则引擎设计",
      description: "定义触发条件、动作与优先级，输出技术方案和评审文档。",
      status: "DOING",
      priority: "P1",
      ownerId: qianyu.id,
      dueDate: new Date("2026-08-20"),
      order: 6,
    },
    {
      projectId: product.id,
      title: "A/B 实验方案",
      description: "设计新引导流程的 A/B 实验方案，明确样本量、指标与灰度节奏。",
      status: "DOING",
      priority: "P1",
      ownerId: linwan.id,
      dueDate: new Date("2026-08-19"),
      order: 7,
    },
    {
      projectId: product.id,
      title: "需求评审机制上线",
      description: "上线需求评审机制并沉淀模板，已覆盖 80% 新需求。",
      status: "DONE",
      priority: "P0",
      ownerId: linwan.id,
      dueDate: new Date("2026-08-08"),
      order: 8,
    },
    {
      projectId: growth.id,
      title: "新用户首周留存分析",
      description: "拆解首周留存漏斗，定位激活关键节点。",
      status: "DOING",
      priority: "P0",
      ownerId: linwan.id,
      dueDate: new Date("2026-08-24"),
      order: 1,
    },
    {
      projectId: growth.id,
      title: "落地页 A/B 测试",
      description: "对首屏卖点文案与 CTA 进行 A/B 测试。",
      status: "TODO",
      priority: "P1",
      ownerId: zhaomin.id,
      dueDate: new Date("2026-08-28"),
      order: 2,
    },
    {
      projectId: growth.id,
      title: "激活推送文案",
      description: "编写 3 套激活推送文案并接入实验平台。",
      status: "TODO",
      priority: "P2",
      ownerId: qianyu.id,
      dueDate: new Date("2026-09-05"),
      order: 3,
    },
  ];

  const createdTasks = {};
  for (const def of taskDefs) {
    const { comments = [], subtasks = [], ...taskData } = def;
    const task = await prisma.task.create({
      data: {
        ...taskData,
        comments: { create: comments },
        subtasks: {
          create: subtasks.map((s, i) => ({ title: s.title, order: i })),
        },
      },
    });
    createdTasks[task.title] = task;
  }

  await prisma.taskDependency.create({
    data: {
      taskId: createdTasks["A/B 实验方案"].id,
      dependsOnId: createdTasks["规则引擎设计"].id,
    },
  });

  const now = new Date();
  await prisma.activity.createMany({
    data: [
      {
        projectId: product.id,
        taskId: createdTasks["优化新用户引导流程"].id,
        actorId: zhaomin.id,
        type: "comment",
        message: "赵敏在任务中发表了评论",
        createdAt: new Date(now.getTime() - 10 * 60 * 1000),
      },
      {
        projectId: product.id,
        taskId: createdTasks["规则引擎设计"].id,
        actorId: qianyu.id,
        type: "updated",
        message: "钱昱更新了任务截止日期",
        createdAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
      },
      {
        projectId: product.id,
        taskId: createdTasks["支付渠道合规检查"].id,
        actorId: zhaomin.id,
        type: "created",
        message: "赵敏创建了任务：支付渠道合规检查",
        createdAt: new Date(now.getTime() - 5 * 60 * 60 * 1000),
      },
    ],
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: linwan.id,
        taskId: createdTasks["优化新用户引导流程"].id,
        title: "赵敏在“优化新用户引导流程”中提到了你",
        body: "建议引导第 2 步加一个“跳过”入口。",
      },
      {
        userId: linwan.id,
        taskId: createdTasks["规则引擎设计"].id,
        title: "“规则引擎设计”即将到期（08-20）",
        body: "剩余 5 天，当前负责人：钱昱。",
      },
      {
        userId: zhaomin.id,
        taskId: createdTasks["支付渠道合规检查"].id,
        title: "“支付渠道合规检查”已逾期",
        body: "请尽快更新进展。",
      },
    ],
  });

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

