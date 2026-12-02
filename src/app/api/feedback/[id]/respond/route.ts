import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const { id: feedbackId } = await context.params;
  const body = await request.json();

  if (!body.responseText && !body.status) {
    return NextResponse.json({ error: "Response text or status required" }, { status: 400 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (body.responseText) {
      await tx.feedbackResponse.create({
        data: {
          feedbackId,
          responderId: session.userId,
          responseText: String(body.responseText).trim(),
        },
      });
    }
    return tx.feedback.update({
      where: { id: feedbackId },
      data: { status: body.status || "RESOLVED" },
      include: { student: { select: { userId: true } } },
    });
  });

  await createNotification({
    userId: updated.student.userId,
    title: "Feedback Response Received",
    message: `An administrator responded to your ${updated.category.toLowerCase()} feedback.`,
    category: "FEEDBACK",
    link: "/student/feedback",
  });

  return NextResponse.json({ feedback: updated });
}
