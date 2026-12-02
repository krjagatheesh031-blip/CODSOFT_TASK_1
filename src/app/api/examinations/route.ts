import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { examinationSchema } from "@/lib/validations";
import { logActivity } from "@/lib/activity";

export async function GET(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const classId = searchParams.get("classId") || "";

  const where: Record<string, unknown> = {};
  if (classId) where.classId = classId;

  if (session.role === "TEACHER" && session.teacherId) {
    const teacherClasses = await prisma.class.findMany({
      where: {
        OR: [
          { classTeacherId: session.teacherId },
          { subjects: { some: { teacherId: session.teacherId } } },
        ],
      },
      select: { id: true },
    });
    const ids = teacherClasses.map((c) => c.id);
    where.classId = classId && ids.includes(classId) ? classId : { in: ids };
  } else if (session.role === "STUDENT" && session.studentId) {
    const student = await prisma.student.findUnique({
      where: { id: session.studentId },
      select: { classId: true },
    });
    if (student) where.classId = student.classId;
  }

  const examinations = await prisma.examination.findMany({
    where,
    include: {
      class: { select: { id: true, name: true, code: true } },
      academicYear: { select: { id: true, name: true } },
      subjects: {
        include: {
          subject: { select: { id: true, code: true, name: true } },
        },
      },
      _count: { select: { results: true } },
    },
    orderBy: { examDate: "desc" },
  });

  return NextResponse.json({ examinations });
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth(["ADMIN", "TEACHER"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = examinationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const { subjectIds, ...data } = parsed.data;

    const exam = await prisma.examination.create({
      data: {
        name: data.name.trim(),
        examType: data.examType,
        classId: data.classId,
        academicYearId: data.academicYearId,
        examDate: new Date(data.examDate),
        maxMarks: data.maxMarks,
        passingMarks: data.passingMarks,
        description: data.description?.trim() || null,
        subjects: {
          create: subjectIds.map((subjectId) => ({
            subjectId,
            maxMarks: data.maxMarks,
            passingMarks: data.passingMarks,
          })),
        },
      },
      include: {
        class: true,
        academicYear: true,
        subjects: { include: { subject: true } },
      },
    });

    await logActivity({
      userId: session.userId,
      action: "EXAM_CREATED",
      entityType: "Examination",
      entityId: exam.id,
      description: `Scheduled examination "${exam.name}" for ${exam.class.code}`,
    });

    return NextResponse.json({ examination: exam }, { status: 201 });
  } catch (error) {
    console.error("POST /api/examinations error:", error);
    return NextResponse.json({ error: "Failed to create examination" }, { status: 500 });
  }
}
