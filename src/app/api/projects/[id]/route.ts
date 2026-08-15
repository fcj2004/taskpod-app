import { prisma } from "@/lib/prisma";
import { ok, fail, requireUserId, HttpError } from "@/lib/http";
import { requireOwner } from "@/lib/permissions";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    await requireOwner(id, userId);
    await prisma.project.delete({ where: { id } });
    return ok({ ok: true });
  } catch (error) {
    return fail(error);
  }
}

