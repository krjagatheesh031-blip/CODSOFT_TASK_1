import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth(["ADMIN", "TEACHER"]);
  if (errorResponse) return errorResponse;

  const body = await request.json();
  const { studentSkillId, assignedProficiency, status, comments } = body;
  if (!studentSkillId || !assignedProficiency || !status) {
    return NextResponse.json({ error: "Missing assessment fields" }, { status: 400 });
  }

  let teacherId = session.teacherId;
  if (!teacherId) {
    const firstTeacher = await prisma.teacher.findFirst({ select: { id: true } });
    teacherId = firstTeacher?.id || "";
  }

  const updated = await prisma.$transaction(async (tx) => {
    const ss = await tx.studentSkill.update({
      where: { id: studentSkillId },
      data: {
        proficiency: assignedProficiency,
        status,
      },
      include: {
        skill: { select: { name: true } },
        student: { select: { userId: true } },
      },
    });

    if (teacherId) {
      await tx.skillAssessment.create({
        data: {
          studentSkillId,
          teacherId,
          assignedProficiency,
          comments: comments || null,
        },
      });
    }

    return ss;
  });

  await createNotification({
    userId: updated.student.userId,
    title: "Skill Assessed",
    message: `Your skill "${updated.skill.name}" was assessed as ${assignedProficiency} (${status}).`,
    category: "SKILL",
    link: "/student/skills",
  });

  return NextResponse.json({ studentSkill: updated });
}
