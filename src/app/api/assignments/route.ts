import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { notifyUsers } from "@/lib/notifications";

const assignmentSchema = z.object({
  title: z.string().min(2).max(160),
  description: z.string().min(5),
  courseId: z.string().optional().nullable(),
  classId: z.string().optional().nullable(),
  dueDate: z.string().min(1),
  maxMarks: z.coerce.number().int().min(1).default(100),
  attachmentUrl: z.string().optional().nullable(),
});

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const where: Record<string, unknown> = {};
  if (session.role === "TEACHER" && session.teacherId) {
    where.teacherId = session.teacherId;
  } else if (session.role === "STUDENT" && session.studentId) {
    const stu = await prisma.student.findUnique({
      where: { id: session.studentId },
      select: { classId: true, courseEnrollments: { select: { courseId: true } } },
    });
    if (stu) {
      const courseIds = stu.courseEnrollments.map((e) => e.courseId);
      where.OR = [{ classId: stu.classId }, { courseId: { in: courseIds } }];
    }
  }

  const assignments = await prisma.assignment.findMany({
    where,
    include: {
      course: { select: { code: true, title: true } },
      class: { select: { code: true, name: true } },
      teacher: { select: { fullName: true } },
      submissions:
        session.role === "STUDENT" && session.studentId
          ? { where: { studentId: session.studentId } }
          : {
              include: {
                student: { select: { id: true, studentId: true, fullName: true } },
              },
            },
    },
    orderBy: { dueDate: "asc" },
  });

  return NextResponse.json({ assignments });
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth(["ADMIN", "TEACHER"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = assignmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid assignment" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    let teacherId = session.teacherId;
    if (!teacherId) {
      const firstTeacher = await prisma.teacher.findFirst({ select: { id: true } });
      teacherId = firstTeacher?.id || "";
    }
    if (!teacherId) {
      return NextResponse.json({ error: "No teacher found to assign" }, { status: 400 });
    }

    const assignment = await prisma.assignment.create({
      data: {
        title: d.title.trim(),
        description: d.description.trim(),
        courseId: d.courseId || null,
        classId: d.classId || null,
        teacherId,
        dueDate: new Date(d.dueDate),
        maxMarks: d.maxMarks,
        attachmentUrl: d.attachmentUrl || null,
      },
    });

    if (d.classId) {
      const students = await prisma.student.findMany({
        where: { classId: d.classId, status: "ACTIVE" },
        select: { userId: true },
      });
      await notifyUsers(
        students.map((s) => s.userId),
        {
          title: "New Assignment Posted",
          message: `${assignment.title} (Due ${new Date(assignment.dueDate).toLocaleDateString()})`,
          category: "ASSIGNMENT",
          link: "/student/assignments",
        }
      );
    }

    return NextResponse.json({ assignment }, { status: 201 });
  } catch (error) {
    console.error("POST /api/assignments error:", error);
    return NextResponse.json({ error: "Failed to create assignment" }, { status: 500 });
  }
}
