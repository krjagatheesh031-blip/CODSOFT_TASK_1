import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { attendanceBulkSchema } from "@/lib/validations";
import { logActivity } from "@/lib/activity";

export async function GET(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const classId = searchParams.get("classId") || "";
    const dateStr = searchParams.get("date") || "";
    const studentId = searchParams.get("studentId") || "";
    const status = searchParams.get("status") || "";

    const where: Record<string, unknown> = {};

    if (session.role === "STUDENT") {
      if (!session.studentId) {
        return NextResponse.json({ error: "Student profile missing" }, { status: 403 });
      }
      where.studentId = session.studentId;
    } else {
      if (studentId) where.studentId = studentId;
      if (classId) where.classId = classId;
    }

    if (status === "PRESENT" || status === "ABSENT" || status === "LATE") {
      where.status = status;
    }

    if (dateStr) {
      const d = new Date(dateStr);
      d.setUTCHours(0, 0, 0, 0);
      where.date = d;
    }

    const records = await prisma.attendance.findMany({
      where,
      include: {
        student: { select: { id: true, studentId: true, fullName: true } },
        class: { select: { id: true, name: true, code: true } },
      },
      orderBy: [{ date: "desc" }, { student: { fullName: "asc" } }],
      take: 300,
    });

    const totalDays = records.length;
    const presentDays = records.filter((r) => r.status === "PRESENT").length;
    const lateDays = records.filter((r) => r.status === "LATE").length;
    const absentDays = records.filter((r) => r.status === "ABSENT").length;
    const percentage =
      totalDays > 0 ? Math.round(((presentDays + lateDays) / totalDays) * 100) : 0;

    return NextResponse.json({
      records,
      summary: { totalDays, presentDays, lateDays, absentDays, percentage },
    });
  } catch (error) {
    console.error("GET /api/attendance error:", error);
    return NextResponse.json({ error: "Failed to fetch attendance" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth(["ADMIN", "TEACHER"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = attendanceBulkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const { classId, date, records } = parsed.data;
    const targetDate = new Date(date);
    targetDate.setUTCHours(0, 0, 0, 0);

    // Teacher authorization check for class
    if (session.role === "TEACHER" && session.teacherId) {
      const assigned = await prisma.class.findFirst({
        where: {
          id: classId,
          OR: [
            { classTeacherId: session.teacherId },
            { subjects: { some: { teacherId: session.teacherId } } },
          ],
        },
      });
      if (!assigned) {
        return NextResponse.json(
          { error: "You are not assigned to mark attendance for this class" },
          { status: 403 }
        );
      }
    }

    // Upsert prevents duplicate records for (studentId, date)
    await prisma.$transaction(
      records.map((rec) =>
        prisma.attendance.upsert({
          where: {
            studentId_date: {
              studentId: rec.studentId,
              date: targetDate,
            },
          },
          update: {
            status: rec.status,
            remarks: rec.remarks || null,
            classId,
            markedById: session.teacherId || session.userId,
          },
          create: {
            studentId: rec.studentId,
            classId,
            date: targetDate,
            status: rec.status,
            remarks: rec.remarks || null,
            markedById: session.teacherId || session.userId,
          },
        })
      )
    );

    await logActivity({
      userId: session.userId,
      action: "ATTENDANCE_MARKED",
      entityType: "Attendance",
      entityId: classId,
      description: `Marked attendance for ${records.length} students on ${targetDate.toISOString().slice(0, 10)}`,
    });

    return NextResponse.json({ success: true, count: records.length });
  } catch (error) {
    console.error("POST /api/attendance error:", error);
    return NextResponse.json({ error: "Failed to save attendance" }, { status: 500 });
  }
}
