import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ok, fail, requireUserId, HttpError } from "@/lib/http";
import { requireMembership } from "@/lib/permissions";

const commentSchema = z.object({
  text: z.string().min(1, "评论不能为空").max(1000),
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
    const parsed = commentSchema.safeParse(body);
    if (!parsed.success) {
      return ok({ error: parsed.error.issues[0]?.message ?? "请检查输入" }, { status: 400 });
    }

    const comment = await prisma.comment.create({
      data: {
        taskId: id,
        authorId: userId,
        text: parsed.data.text,
      },
      include: { author: true },
    });

    await prisma.activity.create({
      data: {
        projectId: task.projectId,
        taskId: id,
        actorId: userId,
        type: "comment",
        message: "发表了评论",
      },
    });

    if (task.ownerId && task.ownerId !== userId) {
      await prisma.notification.create({
        data: {
          userId: task.ownerId,
          taskId: id,
          title: `有人在“${task.title}”中发表了评论`,
          body: parsed.data.text,
        },
      });
    }

    return ok({
      ok: true,
      comment: {
        id: comment.id,
        text: comment.text,
        createdAt: comment.createdAt.toISOString(),
        author: {
          id: comment.author.id,
          name: comment.author.name,
          email: comment.author.email,
          color: comment.author.color,
        },
      },
    });
  } catch (error) {
    return fail(error);
  }
}

