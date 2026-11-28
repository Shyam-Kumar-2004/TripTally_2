import { prisma } from "./prisma";

interface NotifyInput {
  userId: string;
  title: string;
  body: string;
  type: "MESSAGE" | "CLAIM_STATUS" | "APPROVAL" | "BATCH" | "INVOICE";
  entityId?: string;
  link?: string;
}

export async function createNotification(input: NotifyInput) {
  try {
    await prisma.notification.create({
      data: {
        userId: input.userId,
        title: input.title,
        body: input.body,
        type: input.type,
        entityId: input.entityId ?? null,
        link: input.link ?? null,
      },
    });
  } catch (err) {
    console.error("Notification write error:", err);
  }
}

export async function notifyRoleUsers(
  role: string,
  payload: Omit<NotifyInput, "userId">,
  excludeUserId?: string
) {
  try {
    const users = await prisma.user.findMany({
      where: {
        role,
        active: true,
        ...(excludeUserId ? { id: { not: excludeUserId } } : {}),
      },
      select: { id: true },
    });
    if (users.length === 0) return;
    await prisma.notification.createMany({
      data: users.map((u) => ({
        userId: u.id,
        title: payload.title,
        body: payload.body,
        type: payload.type,
        entityId: payload.entityId ?? null,
        link: payload.link ?? null,
      })),
    });
  } catch (err) {
    console.error("Role notification error:", err);
  }
}
