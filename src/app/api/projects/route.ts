import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ok, fail, requireUserId } from "@/lib/http";

const projectSchema = z.object({
  name: z.string().min(1, "请输入项目名称").max(60),
  description: z.string().max(300).optional().default(""),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().default("#4F46E5"),
});

export async function POST(request: Request) {
  try {
    const userId = await requireUserId();
    const body = await request.json().catch(() => null);
    const parsed = projectSchema.safeParse(body);
    if (!parsed.success) {
      return ok({ error: parsed.error.issues[0]?.message ?? "请检查输入" }, { status: 400 });
    }

    const project = await prisma.project.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description,
        color: parsed.data.color,
        ownerId: userId,
        members: {
          create: [{ userId, role: "OWNER" }],
        },
      },
    });

    await prisma.activity.create({
      data: {
        projectId: project.id,
        actorId: userId,
        type: "project_created",
        message: "创建了项目",
      },
    });

    return ok({ ok: true, project });
  } catch (error) {
    return fail(error);
  }
}

