import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { notifyUsers } from "@/lib/notifications";

const entrySchema = z.object({
  classId: z.string().min(1),
  subjectId: z.string().min(1),
  teacherId: z.string().min(1),
  dayOfWeek: z.enum(["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"]),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format"),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format"),
  classroom: z.string().min(1),
});

function overlaps(s1: string, e1: string, s2: string, e2: string): boolean {
  return s1 < e2 && s2 < e1;
}

export async function GET(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const classIdParam = searchParams.get("classId") || "";

  const where: Record<string, unknown> = {};

  if (session.role === "STUDENT" && session.studentId) {
    const stu = await prisma.student.findUnique({
      where: { id: session.studentId },
      select: { classId: true },
    });
    if (stu) where.classId = stu.classId;
  } else if (session.role === "TEACHER" && session.teacherId) {
    where.teacherId = session.teacherId;
  } else if (classIdParam) {
    where.classId = classIdParam;
  }

  const entries = await prisma.timetableEntry.findMany({
    where,
    include: {
      class: { select: { id: true, code: true, name: true } },
      subject: { select: { id: true, code: true, name: true } },
      teacher: { select: { id: true, fullName: true } },
    },
    orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
  });

  return NextResponse.json({ entries });
}

export async function POST(request: Request) {
  const { errorResponse } = await requireAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = entrySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid timetable entry" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.startTime >= d.endTime) {
      return NextResponse.json({ error: "End time must be after start time" }, { status: 400 });
    }

    // Conflict detection on same dayOfWeek for class, teacher, or classroom
    const sameDay = await prisma.timetableEntry.findMany({
      where: {
        dayOfWeek: d.dayOfWeek,
        OR: [
          { classId: d.classId },
          { teacherId: d.teacherId },
          { classroom: d.classroom.trim() },
        ],
      },
      include: {
        class: { select: { code: true } },
        teacher: { select: { fullName: true } },
      },
    });

    for (const ex of sameDay) {
      if (overlaps(d.startTime, d.endTime, ex.startTime, ex.endTime)) {
        if (ex.classId === d.classId) {
          return NextResponse.json(
            { error: `Class ${ex.class.code} already has a session (${ex.startTime}-${ex.endTime})` },
            { status: 409 }
          );
        }
        if (ex.teacherId === d.teacherId) {
          return NextResponse.json(
            { error: `Teacher ${ex.teacher.fullName} has a conflict (${ex.startTime}-${ex.endTime})` },
            { status: 409 }
          );
        }
        return NextResponse.json(
          { error: `Classroom ${d.classroom} is occupied (${ex.startTime}-${ex.endTime})` },
          { status: 409 }
        );
      }
    }

    const cls = await prisma.class.findUnique({
      where: { id: d.classId },
      select: { academicYearId: true, code: true, students: { select: { userId: true } } },
    });
    if (!cls) {
      return NextResponse.json({ error: "Class not found" }, { status: 404 });
    }

    const timetable = await prisma.timetable.upsert({
      where: {
        academicYearId_classId: {
          academicYearId: cls.academicYearId,
          classId: d.classId,
        },
      },
      update: {},
      create: {
        name: `${cls.code} Weekly Schedule`,
        academicYearId: cls.academicYearId,
        classId: d.classId,
        isPublished: true,
      },
    });

    const entry = await prisma.timetableEntry.create({
      data: {
        timetableId: timetable.id,
        classId: d.classId,
        subjectId: d.subjectId,
        teacherId: d.teacherId,
        dayOfWeek: d.dayOfWeek,
        startTime: d.startTime,
        endTime: d.endTime,
        classroom: d.classroom.trim(),
      },
      include: {
        class: { select: { code: true, name: true } },
        subject: { select: { code: true, name: true } },
        teacher: { select: { fullName: true } },
      },
    });

    await notifyUsers(
      cls.students.map((s) => s.userId),
      {
        title: "Timetable Updated",
        message: `${entry.subject.code} scheduled on ${entry.dayOfWeek} (${entry.startTime}-${entry.endTime}) in ${entry.classroom}`,
        category: "TIMETABLE",
        link: "/student/timetable",
      }
    );

    return NextResponse.json({ entry }, { status: 201 });
  } catch (error) {
    console.error("POST /api/timetable error:", error);
    return NextResponse.json({ error: "Failed to create timetable entry" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const { errorResponse } = await requireAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await prisma.timetableEntry.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
