import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ok, fail, requireUserId, HttpError } from "@/lib/http";
import { requireMembership, requireOwner } from "@/lib/permissions";

const updateTaskSchema = z
  .object({
    title: z.string().min(1).max(120).optional(),
    description: z.string().max(2000).optional(),
    status: z.enum(["TODO", "DOING", "DONE"]).optional(),
    priority: z.enum(["P0", "P1", "P2"]).optional(),
    ownerId: z.string().nullable().optional(),
    dueDate: z.string().nullable().optional(),
    order: z.number().optional(),
  })
  .strict();

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const body = await request.json().catch(() => null);
    const parsed = updateTaskSchema.safeParse(body);
    if (!parsed.success) {
      return ok({ error: parsed.error.issues[0]?.message ?? "请检查输入" }, { status: 400 });
    }

    const task = await prisma.task.findUnique({ where: { id } });
    if (!task) throw new HttpError(404, "任务不存在");
    await requireMembership(task.projectId, userId);

    const data: Record<string, unknown> = {};
    if (parsed.data.title !== undefined) data.title = parsed.data.title;
    if (parsed.data.description !== undefined) data.description = parsed.data.description;
    if (parsed.data.status !== undefined) data.status = parsed.data.status;
    if (parsed.data.priority !== undefined) data.priority = parsed.data.priority;
    if (parsed.data.order !== undefined) data.order = parsed.data.order;

    if (parsed.data.dueDate !== undefined) {
      data.dueDate = parsed.data.dueDate ? new Date(parsed.data.dueDate) : null;
    }

    if (parsed.data.ownerId !== undefined) {
      if (parsed.data.ownerId) {
        const ownerMembership = await prisma.projectMember.findUnique({
          where: {
            projectId_userId: {
              projectId: task.projectId,
              userId: parsed.data.ownerId,
            },
          },
        });
        if (!ownerMembership) throw new HttpError(400, "负责人必须是项目成员");
      }
      data.ownerId = parsed.data.ownerId;
    }

    await prisma.task.update({ where: { id }, data });
    await prisma.activity.create({
      data: {
        projectId: task.projectId,
        taskId: id,
        actorId: userId,
        type: "task_updated",
        message: `更新了任务：${task.title}`,
      },
    });

    return ok({ ok: true });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const task = await prisma.task.findUnique({ where: { id } });
    if (!task) throw new HttpError(404, "任务不存在");
    await requireOwner(task.projectId, userId);

    await prisma.task.delete({ where: { id } });
    await prisma.activity.create({
      data: {
        projectId: task.projectId,
        actorId: userId,
        type: "task_deleted",
        message: `删除了任务：${task.title}`,
      },
    });
    return ok({ ok: true });
  } catch (error) {
    return fail(error);
  }
}

