import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ok, fail, requireUserId } from "@/lib/http";

const readSchema = z.object({
  ids: z.array(z.string()).optional(),
});

export async function PATCH(request: Request) {
  try {
    const userId = await requireUserId();
    const body = await request.json().catch(() => null);
    const parsed = readSchema.safeParse(body);
    if (!parsed.success) return ok({ error: "请检查输入" }, { status: 400 });

    const result = await prisma.notification.updateMany({
      where: {
        userId,
        read: false,
        ...(parsed.data.ids ? { id: { in: parsed.data.ids } } : {}),
      },
      data: { read: true },
    });
    return ok({ ok: true, updated: result.count });
  } catch (error) {
    return fail(error);
  }
}

