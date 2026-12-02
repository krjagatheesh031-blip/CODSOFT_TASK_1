import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const where: Record<string, unknown> = {};
  if (session.role === "STUDENT" && session.studentId) {
    where.studentId = session.studentId;
  }

  const studentSkills = await prisma.studentSkill.findMany({
    where,
    include: {
      skill: true,
      student: {
        select: {
          id: true,
          studentId: true,
          fullName: true,
          class: { select: { code: true } },
        },
      },
      assessments: {
        include: { teacher: { select: { fullName: true } } },
        orderBy: { assessedAt: "desc" },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({ studentSkills });
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth(["STUDENT"]);
  if (errorResponse) return errorResponse;
  if (!session.studentId) {
    return NextResponse.json({ error: "Student profile missing" }, { status: 403 });
  }

  const body = await request.json();
  let skillId = body.skillId as string | undefined;

  if (!skillId && body.customSkillName) {
    const createdSkill = await prisma.skill.upsert({
      where: { name: String(body.customSkillName).trim() },
      update: {},
      create: {
        name: String(body.customSkillName).trim(),
        category: body.category || "TECHNICAL",
        isStandard: false,
      },
    });
    skillId = createdSkill.id;
  }

  if (!skillId) {
    return NextResponse.json({ error: "Skill is required" }, { status: 400 });
  }

  const studentSkill = await prisma.studentSkill.upsert({
    where: {
      studentId_skillId: { studentId: session.studentId, skillId },
    },
    update: {
      proficiency: body.proficiency || "BEGINNER",
      experienceMonths: body.experienceMonths ? Number(body.experienceMonths) : null,
      evidenceUrl: body.evidenceUrl || null,
      status: "PENDING",
    },
    create: {
      studentId: session.studentId,
      skillId,
      proficiency: body.proficiency || "BEGINNER",
      experienceMonths: body.experienceMonths ? Number(body.experienceMonths) : null,
      evidenceUrl: body.evidenceUrl || null,
      status: "PENDING",
    },
    include: { skill: true },
  });

  return NextResponse.json({ studentSkill }, { status: 201 });
}
