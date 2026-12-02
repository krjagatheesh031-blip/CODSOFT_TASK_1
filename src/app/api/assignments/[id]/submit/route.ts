import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth(["STUDENT"]);
  if (errorResponse) return errorResponse;
  if (!session.studentId) {
    return NextResponse.json({ error: "Student profile missing" }, { status: 403 });
  }

  const { id: assignmentId } = await context.params;
  const body = await request.json();

  if (!body.content && !body.fileUrl) {
    return NextResponse.json(
      { error: "Provide submission text or upload a file" },
      { status: 400 }
    );
  }

  const assignment = await prisma.assignment.findUnique({ where: { id: assignmentId } });
  if (!assignment) {
    return NextResponse.json({ error: "Assignment not found" }, { status: 404 });
  }

  const isLate = new Date() > assignment.dueDate;
  const submission = await prisma.assignmentSubmission.upsert({
    where: {
      assignmentId_studentId: { assignmentId, studentId: session.studentId },
    },
    update: {
      content: body.content || null,
      fileUrl: body.fileUrl || null,
      submittedAt: new Date(),
      status: isLate ? "LATE" : "SUBMITTED",
    },
    create: {
      assignmentId,
      studentId: session.studentId,
      content: body.content || null,
      fileUrl: body.fileUrl || null,
      status: isLate ? "LATE" : "SUBMITTED",
    },
  });

  return NextResponse.json({ submission }, { status: 201 });
}
