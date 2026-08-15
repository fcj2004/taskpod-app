import { ok, fail, requireUserId } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const userId = await requireUserId();
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        memberships: {
          include: {
            project: {
              include: {
                members: { include: { user: true } },
                tasks: {
                  orderBy: { order: "asc" },
                  include: {
                    owner: true,
                    subtasks: { orderBy: { order: "asc" } },
                    comments: {
                      include: { author: true },
                      orderBy: { createdAt: "asc" },
                    },
                    dependencies: {
                      include: {
                        dependsOn: { select: { id: true, title: true, status: true } },
                      },
                    },
                    dependedOnBy: {
                      include: {
                        task: { select: { id: true, title: true, status: true } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        notifications: { orderBy: { createdAt: "desc" } },
      },
    });

    if (!user) {
      return ok({ error: "用户不存在" }, { status: 404 });
    }

    const projectIds = user.memberships.map((m) => m.projectId);
    const activities = projectIds.length
      ? await prisma.activity.findMany({
          where: { projectId: { in: projectIds } },
          orderBy: { createdAt: "desc" },
          take: 60,
          include: { actor: true },
        })
      : [];

    const toUser = (u: { id: string; name: string; email: string; color: string }) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      color: u.color,
    });

    const projects = user.memberships.map((m) => ({
      id: m.project.id,
      name: m.project.name,
      description: m.project.description,
      color: m.project.color,
      role: m.role,
      members: m.project.members.map((pm) => ({
        id: pm.id,
        userId: pm.userId,
        name: pm.user.name,
        email: pm.user.email,
        color: pm.user.color,
        role: pm.role,
      })),
      tasks: m.project.tasks.map((task) => ({
        id: task.id,
        projectId: task.projectId,
        title: task.title,
        description: task.description,
        status: task.status,
        priority: task.priority,
        owner: task.owner ? toUser(task.owner) : null,
        dueDate: task.dueDate ? task.dueDate.toISOString() : null,
        order: task.order,
        subtasks: task.subtasks.map((s) => ({
          id: s.id,
          title: s.title,
          done: s.done,
          order: s.order,
        })),
        comments: task.comments.map((c) => ({
          id: c.id,
          text: c.text,
          createdAt: c.createdAt.toISOString(),
          author: toUser(c.author),
        })),
        dependencies: task.dependencies.map((d) => ({
          id: d.id,
          taskId: d.dependsOnId,
          title: d.dependsOn.title,
          status: d.dependsOn.status,
        })),
        dependedOnBy: task.dependedOnBy.map((d) => ({
          id: d.id,
          taskId: d.taskId,
          title: d.task.title,
          status: d.task.status,
        })),
        createdAt: task.createdAt.toISOString(),
        updatedAt: task.updatedAt.toISOString(),
      })),
    }));

    return ok({
      user: toUser(user),
      projects,
      notifications: user.notifications.map((n) => ({
        id: n.id,
        taskId: n.taskId,
        title: n.title,
        body: n.body,
        read: n.read,
        createdAt: n.createdAt.toISOString(),
      })),
      activities: activities.map((a) => ({
        id: a.id,
        projectId: a.projectId,
        taskId: a.taskId,
        message: a.message,
        actor: toUser(a.actor),
        createdAt: a.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    return fail(error);
  }
}

