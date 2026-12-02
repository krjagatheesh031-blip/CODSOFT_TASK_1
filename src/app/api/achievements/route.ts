import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

const achievementSchema = z.object({
  title: z.string().min(2).max(160),
  description: z.string().min(5),
  category: z.enum([
    "ACADEMIC_EXCELLENCE",
    "HACKATHON_PARTICIPATION",
    "HACKATHON_WINNER",
    "TECHNICAL_COMPETITION",
    "SPORTS",
    "CULTURAL_ACTIVITIES",
    "LEADERSHIP",
    "VOLUNTEERING",
    "RESEARCH_PUBLICATIONS",
    "OTHER",
  ]),
  achievementDate: z.string().min(1),
  organization: z.string().min(2),
  evidenceUrl: z.string().optional().nullable(),
});

export async function GET(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") || "";

  const where: Record<string, unknown> = {};
  if (status) where.status = status;

  if (session.role === "STUDENT" && session.studentId) {
    where.studentId = session.studentId;
  } else if (session.role === "TEACHER" && session.teacherId) {
    const cls = await prisma.class.findMany({
      where: {
        OR: [
          { classTeacherId: session.teacherId },
          { subjects: { some: { teacherId: session.teacherId } } },
        ],
      },
      select: { id: true },
    });
    where.student = { classId: { in: cls.map((c) => c.id) } };
  }

  const achievements = await prisma.achievement.findMany({
    where,
    include: {
      student: {
        select: {
          id: true,
          studentId: true,
          fullName: true,
          class: { select: { code: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ achievements });
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth(["STUDENT"]);
  if (errorResponse) return errorResponse;
  if (!session.studentId) {
    return NextResponse.json({ error: "Student profile missing" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = achievementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid achievement data" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const achievement = await prisma.achievement.create({
      data: {
        studentId: session.studentId,
        title: d.title.trim(),
        description: d.description.trim(),
        category: d.category,
        achievementDate: new Date(d.achievementDate),
        organization: d.organization.trim(),
        evidenceUrl: d.evidenceUrl || null,
        status: "PENDING",
      },
    });

    return NextResponse.json({ achievement }, { status: 201 });
  } catch (error) {
    console.error("POST /api/achievements error:", error);
    return NextResponse.json({ error: "Failed to submit achievement" }, { status: 500 });
  }
}
