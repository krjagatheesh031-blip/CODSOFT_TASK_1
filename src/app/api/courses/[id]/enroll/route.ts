import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth(["STUDENT"]);
  if (errorResponse) return errorResponse;
  if (!session.studentId) {
    return NextResponse.json({ error: "Student profile missing" }, { status: 403 });
  }

  const { id } = await context.params;
  const enrollment = await prisma.courseEnrollment.upsert({
    where: {
      courseId_studentId: { courseId: id, studentId: session.studentId },
    },
    update: {},
    create: {
      courseId: id,
      studentId: session.studentId,
      progressPct: 0,
    },
  });

  return NextResponse.json({ enrollment }, { status: 201 });
}
