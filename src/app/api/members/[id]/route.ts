import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ok, fail, requireUserId, HttpError } from "@/lib/http";
import { requireOwner } from "@/lib/permissions";

const roleSchema = z.object({
  role: z.enum(["OWNER", "MEMBER"]),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const member = await prisma.projectMember.findUnique({
      where: { id },
      include: { user: true },
    });
    if (!member) throw new HttpError(404, "成员不存在");
    await requireOwner(member.projectId, userId);

    const body = await request.json().catch(() => null);
    const parsed = roleSchema.safeParse(body);
    if (!parsed.success) return ok({ error: "请选择角色" }, { status: 400 });

    await prisma.projectMember.update({
      where: { id },
      data: { role: parsed.data.role },
    });

    await prisma.activity.create({
      data: {
        projectId: member.projectId,
        actorId: userId,
        type: "role_changed",
        message: `将 ${member.user.name} 的角色改为 ${parsed.data.role === "OWNER" ? "Owner" : "Member"}`,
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
    const member = await prisma.projectMember.findUnique({
      where: { id },
      include: { user: true },
    });
    if (!member) throw new HttpError(404, "成员不存在");
    await requireOwner(member.projectId, userId);

    const ownerCount = await prisma.projectMember.count({
      where: { projectId: member.projectId, role: "OWNER" },
    });
    if (member.role === "OWNER" && ownerCount <= 1) {
      throw new HttpError(400, "至少保留一名 Owner");
    }

    await prisma.projectMember.delete({ where: { id } });
    await prisma.activity.create({
      data: {
        projectId: member.projectId,
        actorId: userId,
        type: "member_removed",
        message: `移除了成员 ${member.user.name}`,
      },
    });
    return ok({ ok: true });
  } catch (error) {
    return fail(error);
  }
}

