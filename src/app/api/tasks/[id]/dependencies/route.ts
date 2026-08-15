import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ok, fail, requireUserId, HttpError } from "@/lib/http";
import { requireMembership } from "@/lib/permissions";

const dependencySchema = z.object({
  dependsOnId: z.string().min(1),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const task = await prisma.task.findUnique({ where: { id } });
    if (!task) throw new HttpError(404, "任务不存在");
    await requireMembership(task.projectId, userId);

    const body = await request.json().catch(() => null);
    const parsed = dependencySchema.safeParse(body);
    if (!parsed.success) return ok({ error: "请选择依赖任务" }, { status: 400 });
    if (parsed.data.dependsOnId === id) throw new HttpError(400, "不能依赖自己");

    const dependsOn = await prisma.task.findUnique({
      where: { id: parsed.data.dependsOnId },
    });
    if (!dependsOn || dependsOn.projectId !== task.projectId) {
      throw new HttpError(400, "依赖任务不在同一项目");
    }

    await prisma.taskDependency.upsert({
      where: {
        taskId_dependsOnId: {
          taskId: id,
          dependsOnId: parsed.data.dependsOnId,
        },
      },
      create: {
        taskId: id,
        dependsOnId: parsed.data.dependsOnId,
      },
      update: {},
    });

    await prisma.activity.create({
      data: {
        projectId: task.projectId,
        taskId: id,
        actorId: userId,
        type: "dependency_added",
        message: `为“${task.title}”添加了依赖`,
      },
    });
    return ok({ ok: true });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const task = await prisma.task.findUnique({ where: { id } });
    if (!task) throw new HttpError(404, "任务不存在");
    await requireMembership(task.projectId, userId);

    const body = await request.json().catch(() => null);
    const parsed = dependencySchema.safeParse(body);
    if (!parsed.success) return ok({ error: "请选择依赖任务" }, { status: 400 });

    await prisma.taskDependency.deleteMany({
      where: { taskId: id, dependsOnId: parsed.data.dependsOnId },
    });
    return ok({ ok: true });
  } catch (error) {
    return fail(error);
  }
}

