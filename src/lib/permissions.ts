import { prisma } from "@/lib/prisma";
import { HttpError } from "@/lib/http";
import type { Role } from "@/lib/types";

export async function getMembership(projectId: string, userId: string) {
  return prisma.projectMember.findUnique({
    where: {
      projectId_userId: {
        projectId,
        userId,
      },
    },
  });
}

export async function requireMembership(projectId: string, userId: string) {
  const membership = await getMembership(projectId, userId);
  if (!membership) {
    throw new HttpError(403, "你不是该项目成员");
  }
  return membership;
}

export async function requireOwner(projectId: string, userId: string) {
  const membership = await requireMembership(projectId, userId);
  if (membership.role !== "OWNER") {
    throw new HttpError(403, "仅 Owner 可执行此操作");
  }
  return membership;
}

export function canDelete(memberRole: Role | null | undefined) {
  return memberRole === "OWNER";
}

