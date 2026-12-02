import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAuth(["ADMIN", "TEACHER"]);
  if (errorResponse) return errorResponse;

  const { id: submissionId } = await context.params;
  const body = await request.json();

  const updated = await prisma.assignmentSubmission.update({
    where: { id: submissionId },
    data: {
      marksObtained: Number(body.marksObtained),
      feedback: body.feedback ? String(body.feedback).trim() : null,
      status: "GRADED",
      gradedAt: new Date(),
    },
    include: {
      student: { select: { userId: true } },
      assignment: { select: { title: true, maxMarks: true } },
    },
  });

  await createNotification({
    userId: updated.student.userId,
    title: "Assignment Graded",
    message: `You scored ${updated.marksObtained}/${updated.assignment.maxMarks} on "${updated.assignment.title}"`,
    category: "ASSIGNMENT",
    link: "/student/assignments",
  });

  return NextResponse.json({ submission: updated });
}
