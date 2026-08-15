import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ok, fail, requireUserId, HttpError } from "@/lib/http";
import { requireMembership } from "@/lib/permissions";

const createTaskSchema = z.object({
  projectId: z.string().min(1),
  title: z.string().min(1, "任务标题不能为空").max(120),
  description: z.string().max(2000).optional().default(""),
  priority: z.enum(["P0", "P1", "P2"]).default("P1"),
  ownerId: z.string().optional().nullable(),
  dueDate: z.string().optional().nullable(),
});

export async function POST(request: Request) {
  try {
    const userId = await requireUserId();
    const body = await request.json().catch(() => null);
    const parsed = createTaskSchema.safeParse(body);
    if (!parsed.success) {
      return ok({ error: parsed.error.issues[0]?.message ?? "请检查输入" }, { status: 400 });
    }

    const { projectId, title, description, priority, ownerId, dueDate } = parsed.data;
    await requireMembership(projectId, userId);

    if (ownerId) {
      const ownerMembership = await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId, userId: ownerId } },
      });
      if (!ownerMembership) {
        throw new HttpError(400, "负责人必须是项目成员");
      }
    }

    const last = await prisma.task.findFirst({
      where: { projectId, status: "TODO" },
      orderBy: { order: "desc" },
    });

    const task = await prisma.task.create({
      data: {
        projectId,
        title,
        description,
        priority,
        ownerId: ownerId || null,
        dueDate: dueDate ? new Date(dueDate) : null,
        order: (last?.order ?? 0) + 1,
      },
    });

    await prisma.activity.create({
      data: {
        projectId,
        taskId: task.id,
        actorId: userId,
        type: "task_created",
        message: `创建了任务：${title}`,
      },
    });

    if (ownerId && ownerId !== userId) {
      await prisma.notification.create({
        data: {
          userId: ownerId,
          taskId: task.id,
          title: `你被分配了任务：${title}`,
          body: description || "请及时查看并更新进展。",
        },
      });
    }

    return ok({ ok: true, taskId: task.id });
  } catch (error) {
    return fail(error);
  }
}

