import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ok, fail, requireUserId, HttpError } from "@/lib/http";
import { requireMembership } from "@/lib/permissions";

const updateSubtaskSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  done: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; subId: string }> },
) {
  try {
    const userId = await requireUserId();
    const { id, subId } = await params;
    const task = await prisma.task.findUnique({ where: { id } });
    if (!task) throw new HttpError(404, "任务不存在");
    await requireMembership(task.projectId, userId);

    const subtask = await prisma.subtask.findUnique({ where: { id: subId } });
    if (!subtask || subtask.taskId !== id) throw new HttpError(404, "子任务不存在");

    const body = await request.json().catch(() => null);
    const parsed = updateSubtaskSchema.safeParse(body);
    if (!parsed.success) {
      return ok({ error: "请检查输入" }, { status: 400 });
    }

    await prisma.subtask.update({
      where: { id: subId },
      data: {
        title: parsed.data.title,
        done: parsed.data.done,
      },
    });
    return ok({ ok: true });
  } catch (error) {
    return fail(error);
  }
}

