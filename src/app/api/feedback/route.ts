import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

const feedbackSchema = z.object({
  category: z.enum(["TEACHER", "COURSE", "MATERIAL", "FACILITY", "OVERALL"]),
  targetName: z.string().optional().nullable(),
  rating: z.coerce.number().int().min(1).max(5),
  comments: z.string().min(5),
  isAnonymous: z.boolean().default(false),
});

export async function GET(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") || "";

  const where: Record<string, unknown> = {};
  if (category) where.category = category;
  if (session.role === "STUDENT" && session.studentId) {
    where.studentId = session.studentId;
  }

  const rows = await prisma.feedback.findMany({
    where,
    include: {
      student: {
        select: { id: true, studentId: true, fullName: true },
      },
      responses: {
        include: { responder: { select: { name: true, role: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Only ADMIN can view identity behind anonymous feedback
  const feedbacks = rows.map((f) => ({
    ...f,
    student:
      f.isAnonymous && session.role !== "ADMIN" && session.studentId !== f.studentId
        ? { id: "anonymous", studentId: "ANON", fullName: "Anonymous Student" }
        : f.student,
  }));

  return NextResponse.json({ feedbacks });
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth(["STUDENT"]);
  if (errorResponse) return errorResponse;
  if (!session.studentId) {
    return NextResponse.json({ error: "Student profile missing" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid feedback" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const feedback = await prisma.feedback.create({
    data: {
      studentId: session.studentId,
      category: d.category,
      targetName: d.targetName?.trim() || null,
      rating: d.rating,
      comments: d.comments.trim(),
      isAnonymous: d.isAnonymous,
    },
  });

  return NextResponse.json({ feedback }, { status: 201 });
}
