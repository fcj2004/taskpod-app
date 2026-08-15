import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ok, fail, requireUserId, HttpError } from "@/lib/http";
import { requireOwner } from "@/lib/permissions";

const inviteSchema = z.object({
  projectId: z.string().min(1),
  email: z.string().email("请输入有效邮箱"),
  role: z.enum(["OWNER", "MEMBER"]).default("MEMBER"),
});

export async function POST(request: Request) {
  try {
    const userId = await requireUserId();
    const body = await request.json().catch(() => null);
    const parsed = inviteSchema.safeParse(body);
    if (!parsed.success) {
      return ok({ error: parsed.error.issues[0]?.message ?? "请检查输入" }, { status: 400 });
    }

    const { projectId, email, role } = parsed.data;
    await requireOwner(projectId, userId);

    const normalizedEmail = email.toLowerCase().trim();
    let invited = await prisma.user.findUnique({ where: { email: normalizedEmail } });

    if (!invited) {
      const localName = normalizedEmail.split("@")[0];
      invited = await prisma.user.create({
        data: {
          name: localName,
          email: normalizedEmail,
          passwordHash: await bcrypt.hash("welcome123", 10),
          color: "#0EA5E9",
        },
      });
    }

    const member = await prisma.projectMember.upsert({
      where: {
        projectId_userId: { projectId, userId: invited.id },
      },
      create: {
        projectId,
        userId: invited.id,
        role,
      },
      update: { role },
      include: { user: true },
    });

    await prisma.activity.create({
      data: {
        projectId,
        actorId: userId,
        type: "member_invited",
        message: `邀请了 ${invited.name} 加入项目`,
      },
    });

    await prisma.notification.create({
      data: {
        userId: invited.id,
        title: `你被邀请加入项目`,
        body: `账号 ${invited.email}，默认密码 welcome123，请登录后尽快修改。`,
      },
    });

    return ok({
      ok: true,
      member: {
        id: member.id,
        userId: member.userId,
        name: member.user.name,
        email: member.user.email,
        color: member.user.color,
        role: member.role,
      },
    });
  } catch (error) {
    return fail(error);
  }
}

