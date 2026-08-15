import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ok, fail, requireUserId, HttpError } from "@/lib/http";
import { requireMembership } from "@/lib/permissions";
import { handleAiCommand } from "@/lib/ai";

const chatSchema = z.object({
  message: z.string().min(1).max(500),
  projectId: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const userId = await requireUserId();
    const body = await request.json().catch(() => null);
    const parsed = chatSchema.safeParse(body);
    if (!parsed.success) return ok({ error: "请输入消息" }, { status: 400 });
    await requireMembership(parsed.data.projectId, userId);

    const actor = await prisma.user.findUnique({ where: { id: userId } });
    if (!actor) throw new HttpError(401, "用户不存在");

    const result = await handleAiCommand({
      message: parsed.data.message,
      projectId: parsed.data.projectId,
      userId,
      actorName: actor.name,
    });
    return ok(result);
  } catch (error) {
    return fail(error);
  }
}

