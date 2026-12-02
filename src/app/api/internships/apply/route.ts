import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth(["STUDENT"]);
  if (errorResponse) return errorResponse;
  if (!session.studentId) {
    return NextResponse.json({ error: "Student profile missing" }, { status: 403 });
  }

  const body = await request.json();
  if (!body.internshipId) {
    return NextResponse.json({ error: "Internship ID required" }, { status: 400 });
  }

  const application = await prisma.internshipApplication.upsert({
    where: {
      internshipId_studentId: {
        internshipId: String(body.internshipId),
        studentId: session.studentId,
      },
    },
    update: {
      resumeUrl: body.resumeUrl || null,
      coverNote: body.coverNote || null,
    },
    create: {
      internshipId: String(body.internshipId),
      studentId: session.studentId,
      resumeUrl: body.resumeUrl || null,
      coverNote: body.coverNote || null,
      status: "APPLIED",
    },
  });

  return NextResponse.json({ application }, { status: 201 });
}
