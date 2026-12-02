import { prisma } from "@/lib/prisma";

export async function createNotification(params: {
  userId: string;
  title: string;
  message: string;
  category?: string;
  link?: string;
}) {
  try {
    await prisma.notification.create({
      data: {
        userId: params.userId,
        title: params.title,
        message: params.message,
        category: params.category || "SYSTEM",
        link: params.link || null,
      },
    });
  } catch (err) {
    console.error("Failed to create notification:", err);
  }
}

export async function notifyUsers(
  userIds: string[],
  params: { title: string; message: string; category?: string; link?: string }
) {
  if (userIds.length === 0) return;
  try {
    await prisma.notification.createMany({
      data: userIds.map((userId) => ({
        userId,
        title: params.title,
        message: params.message,
        category: params.category || "SYSTEM",
        link: params.link || null,
      })),
    });
  } catch (err) {
    console.error("Failed to batch notify users:", err);
  }
}
