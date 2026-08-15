import { prisma } from "@/lib/prisma";

type AiContext = {
  message: string;
  projectId: string;
  userId: string;
  actorName: string;
};

const STATUS_TEXT: Record<string, string> = {
  TODO: "待办",
  DOING: "进行中",
  DONE: "已完成",
};

function fmtDue(value: Date | null) {
  if (!value) return "未设置";
  return `${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}

function helpText() {
  return [
    "我可以帮你处理任务，试试下面这些说法：",
    "",
    "1. 创建任务：优化结算页 给 林晚 P1 8月25日",
    "2. 查任务",
    "3. 生成周报",
    "4. 优先级建议",
  ].join("\n");
}

export async function handleAiCommand({
  message,
  projectId,
  userId,
  actorName,
}: AiContext) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      tasks: {
        include: { owner: true, dependencies: { include: { dependsOn: true } } },
        orderBy: { order: "asc" },
      },
      members: { include: { user: true } },
    },
  });
  if (!project) return { text: "项目不存在，请先切换到有效项目。" };

  const m = message.trim();
  if (/创建任务/.test(m)) {
    const result = await createTaskFromMessage(m, project, userId, actorName);
    return result;
  }
  if (/周报|周报|汇报/.test(m)) {
    return { text: weeklyReport(project.tasks) };
  }
  if (/查任务|有哪些任务|任务列表|列表/.test(m)) {
    return { text: taskList(project.tasks) };
  }
  if (/优先级|排序|建议|先做/.test(m)) {
    return { text: prioritySuggestions(project.tasks) };
  }
  if (/风险|扫描/.test(m)) {
    return { text: riskReport(project.tasks) };
  }
  return { text: helpText() };
}

async function createTaskFromMessage(
  message: string,
  project: any,
  actorId: string,
  actorName: string,
) {
  let title = message.replace(/创建任务/g, "").replace(/^[：:\s，,。]+/, "").trim();
  let ownerId: string | null = null;

  const nameMatch = message.match(/给\s*([\u4e00-\u9fa5A-Za-z]{1,12})/);
  if (nameMatch) {
    const name = nameMatch[1];
    const member = project.members.find(
      (pm: any) => pm.user.name.includes(name) || name.includes(pm.user.name),
    );
    if (member) {
      ownerId = member.userId;
      title = title.replace(new RegExp(`给\\s*${name}`), "").replace(/^[：:\s，,。]+/, "");
    }
  }

  const prioMatch = title.match(/P([0-2])/);
  const priority = prioMatch ? (`P${prioMatch[1]}` as "P0" | "P1" | "P2") : "P1";
  title = title.replace(/P[0-2]/g, "").trim();

  const dateMatch = title.match(/(\d{1,2})月(\d{1,2})日/);
  let dueDate: Date | null = null;
  if (dateMatch) {
    const now = new Date();
    dueDate = new Date(now.getFullYear(), Number(dateMatch[1]) - 1, Number(dateMatch[2]));
    title = title.replace(/(\d{1,2})月(\d{1,2})日/g, "").trim();
  }

  title = title.replace(/[，,。]+$/g, "").trim();
  if (!title) {
    return {
      text: "我没识别到任务标题。可以这样写：创建任务：优化结算页 给 林晚 P1 8月25日",
    };
  }

  const last = await prisma.task.findFirst({
    where: { projectId: project.id, status: "TODO" },
    orderBy: { order: "desc" },
  });
  const task = await prisma.task.create({
    data: {
      projectId: project.id,
      title,
      priority,
      ownerId,
      dueDate,
      order: (last?.order ?? 0) + 1,
    },
  });

  await prisma.activity.create({
    data: {
      projectId: project.id,
      taskId: task.id,
      actorId,
      type: "ai_created",
      message: `${actorName} 通过 AI 创建了任务：${title}`,
    },
  });

  if (ownerId && ownerId !== actorId) {
    await prisma.notification.create({
      data: {
        userId: ownerId,
        taskId: task.id,
        title: `你被 AI 分配了任务：${title}`,
        body: "由 AI 对话创建。",
      },
    });
  }

  return {
    text: `已创建任务「${title}」\n- 优先级：${priority}\n- 负责人：${ownerId ? project.members.find((pm: any) => pm.userId === ownerId)?.user.name : "未分配"}\n- 截止：${dueDate ? fmtDue(dueDate) : "未设置"}`,
  };
}

function weeklyReport(tasks: any[]) {
  const done = tasks.filter((t) => t.status === "DONE").length;
  const doing = tasks.filter((t) => t.status === "DOING").length;
  const overdue = tasks.filter(
    (t) => t.status !== "DONE" && t.dueDate && new Date(t.dueDate) < new Date(),
  ).length;
  const lines = [
    "## 本周进展",
    "",
    `- 已完成 ${done} 项，进行中 ${doing} 项，逾期 ${overdue} 项。`,
    "",
    "## 阻塞与风险",
    "",
  ];
  const blocked = tasks.filter(
    (t) => t.status !== "DONE" && t.dueDate && new Date(t.dueDate) < new Date(),
  );
  lines.push(
    ...(blocked.length
      ? blocked.map((t) => `- 「${t.title}」已逾期，需尽快确认进展。`)
      : ["- 暂无逾期任务。"]),
  );
  lines.push("", "## 下周计划", "", "- 优先推进 P0 与逾期任务，锁定研发资源。", "");
  return lines.join("\n");
}

function taskList(tasks: any[]) {
  if (!tasks.length) return "当前项目还没有任务。";
  return tasks
    .map(
      (t) =>
        `- [${t.priority}] ${t.title}（${STATUS_TEXT[t.status]}，负责人：${t.owner?.name ?? "未分配"}，截止：${fmtDue(t.dueDate)}）`,
    )
    .join("\n");
}

function prioritySuggestions(tasks: any[]) {
  const sorted = [...tasks]
    .filter((t) => t.status !== "DONE")
    .sort((a, b) => {
      const prio = { P0: 0, P1: 1, P2: 2 }[a.priority as "P0" | "P1" | "P2"] -
        { P0: 0, P1: 1, P2: 2 }[b.priority as "P0" | "P1" | "P2"];
      if (prio !== 0) return prio;
      return new Date(a.dueDate ?? "9999").getTime() - new Date(b.dueDate ?? "9999").getTime();
    });
  return [
    "建议处理顺序：",
    "",
    ...sorted.slice(0, 6).map(
      (t, i) =>
        `${i + 1}. ${t.title}（${t.priority} · 截止 ${fmtDue(t.dueDate)}${t.dueDate && new Date(t.dueDate) < new Date() ? " · 已逾期" : ""}）`,
    ),
    "",
    "提示：逾期任务应优先处理，避免阻塞下游依赖。",
  ].join("\n");
}

function riskReport(tasks: any[]) {
  const overdue = tasks.filter(
    (t) => t.status !== "DONE" && t.dueDate && new Date(t.dueDate) < new Date(),
  );
  const withDeps = tasks.filter((t) => t.dependencies?.length);
  const lines = [
    "## 项目风险扫描",
    "",
    `- 逾期任务：${overdue.length} 项`,
    `- 存在依赖的任务：${withDeps.length} 项`,
    "",
    "### 风险项",
    "",
  ];
  if (overdue.length) {
    lines.push(...overdue.map((t) => `- 🔴 「${t.title}」已逾期，需尽快确认进展。`));
  } else {
    lines.push("- 暂无逾期任务。");
  }
  if (withDeps.length) {
    lines.push(...withDeps.map((t) => `- 🟡 「${t.title}」存在前置依赖，注意排期联动。`));
  }
  lines.push("", "建议优先处理逾期与 P0 任务，并锁定阻塞项资源。");
  return lines.join("\n");
}
