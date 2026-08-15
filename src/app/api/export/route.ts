import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fail, requireUserId, HttpError } from "@/lib/http";
import { requireMembership } from "@/lib/permissions";

const STATUS_TEXT: Record<string, string> = {
  TODO: "待办",
  DOING: "进行中",
  DONE: "已完成",
};

function fmtDate(value: Date | null) {
  if (!value) return "未设置";
  const d = new Date(value);
  return `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function toMarkdown(project: any) {
  const tasks = project.tasks;
  const done = tasks.filter((t: any) => t.status === "DONE").length;
  const overdue = tasks.filter(
    (t: any) => t.status !== "DONE" && t.dueDate && new Date(t.dueDate) < new Date(),
  ).length;
  const lines = [
    `# ${project.name}`,
    "",
    `> 导出时间：${new Date().toLocaleString("zh-CN")}`,
    "",
    "## 概览",
    "",
    `- 总任务：${tasks.length}`,
    `- 已完成：${done}`,
    `- 逾期：${overdue}`,
    "",
  ];

  for (const status of ["TODO", "DOING", "DONE"]) {
    const group = tasks.filter((t: any) => t.status === status);
    lines.push(`## ${STATUS_TEXT[status]}（${group.length}）`, "");
    for (const t of group) {
      lines.push(
        `- [${t.priority}] ${t.title}（负责人：${t.owner?.name ?? "未分配"}，截止：${fmtDate(t.dueDate)}）`,
      );
    }
    lines.push("");
  }

  lines.push("## 下周计划", "", "- 持续推进进行中任务，优先处理逾期与 P0 任务。", "");
  return lines.join("\n");
}

export async function GET(request: Request) {
  try {
    const userId = await requireUserId();
    const url = new URL(request.url);
    const projectId = url.searchParams.get("projectId");
    const format = url.searchParams.get("format") ?? "md";
    if (!projectId) throw new HttpError(400, "缺少项目 ID");
    await requireMembership(projectId, userId);

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        members: { include: { user: true } },
        tasks: {
          include: {
            owner: true,
            subtasks: true,
            comments: { include: { author: true } },
          },
          orderBy: { order: "asc" },
        },
      },
    });
    if (!project) throw new HttpError(404, "项目不存在");

    if (format === "json") {
      const payload = {
        name: project.name,
        description: project.description,
        exportedAt: new Date().toISOString(),
        tasks: project.tasks.map((t) => ({
          title: t.title,
          status: t.status,
          priority: t.priority,
          owner: t.owner?.name ?? null,
          dueDate: t.dueDate,
          description: t.description,
          subtasks: t.subtasks,
          comments: t.comments.map((c) => ({
            author: c.author.name,
            text: c.text,
            createdAt: c.createdAt,
          })),
        })),
      };
      return new NextResponse(JSON.stringify(payload, null, 2), {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": 'attachment; filename="taskpod-export.json"',
        },
      });
    }

    return new NextResponse(toMarkdown(project), {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": 'attachment; filename="taskpod-export.md"',
      },
    });
  } catch (error) {
    return fail(error);
  }
}

