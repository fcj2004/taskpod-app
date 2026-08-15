import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ok, fail, requireUserId, HttpError } from "@/lib/http";
import { requireMembership } from "@/lib/permissions";

const subtaskSchema = z.object({
  title: z.string().min(1, "子任务标题不能为空").max(120),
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
    const parsed = subtaskSchema.safeParse(body);
    if (!parsed.success) {
      return ok({ error: parsed.error.issues[0]?.message ?? "请检查输入" }, { status: 400 });
    }

    const last = await prisma.subtask.findFirst({
      where: { taskId: id },
      orderBy: { order: "desc" },
    });

    const subtask = await prisma.subtask.create({
      data: {
        taskId: id,
        title: parsed.data.title,
        order: (last?.order ?? 0) + 1,
      },
    });

    await prisma.activity.create({
      data: {
        projectId: task.projectId,
        taskId: id,
        actorId: userId,
        type: "subtask_created",
        message: `为任务添加了子任务：${parsed.data.title}`,
      },
    });

    return ok({ ok: true, subtaskId: subtask.id });
  } catch (error) {
    return fail(error);
  }
}

