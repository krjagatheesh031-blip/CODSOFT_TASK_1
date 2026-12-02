import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth(["ADMIN", "TEACHER"]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const body = await request.json();
  const status = body.status;
  if (status !== "APPROVED" && status !== "REJECTED") {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const ach = await tx.achievement.update({
      where: { id },
      data: {
        status,
        reviewedById: session.userId,
        reviewComment: body.reviewComment ? String(body.reviewComment).trim() : null,
        reviewedAt: new Date(),
      },
      include: { student: { select: { userId: true } } },
    });

    await tx.approvalHistory.create({
      data: {
        entityType: "Achievement",
        entityId: id,
        action: status,
        comment: body.reviewComment || null,
        actorId: session.userId,
      },
    });

    return ach;
  });

  await createNotification({
    userId: updated.student.userId,
    title: `Achievement ${status === "APPROVED" ? "Approved" : "Rejected"}`,
    message: `Your achievement "${updated.title}" was ${status.toLowerCase()}.`,
    category: "ACHIEVEMENT",
    link: "/student/achievements",
  });

  return NextResponse.json({ achievement: updated });
}
