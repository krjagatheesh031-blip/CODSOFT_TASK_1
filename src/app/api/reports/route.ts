import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  const { errorResponse } = await requireAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const [departments, classes, attendances, results, fees] = await Promise.all([
    prisma.department.findMany({
      include: { _count: { select: { students: true, teachers: true, classes: true } } },
    }),
    prisma.class.findMany({
      include: {
        department: { select: { code: true, name: true } },
        _count: { select: { students: true } },
      },
    }),
    prisma.attendance.findMany({
      include: { class: { select: { code: true, name: true } } },
    }),
    prisma.examResult.findMany({
      include: {
        examination: { select: { name: true } },
        subject: { select: { code: true, name: true } },
      },
    }),
    prisma.fee.findMany({
      include: {
        student: { select: { studentId: true, fullName: true } },
      },
    }),
  ]);

  // Attendance by class
  const attByClass = new Map<
    string,
    { code: string; name: string; total: number; present: number; absent: number; late: number }
  >();
  for (const a of attendances) {
    if (!attByClass.has(a.classId)) {
      attByClass.set(a.classId, {
        code: a.class.code,
        name: a.class.name,
        total: 0,
        present: 0,
        absent: 0,
        late: 0,
      });
    }
    const row = attByClass.get(a.classId)!;
    row.total++;
    if (a.status === "PRESENT") row.present++;
    else if (a.status === "ABSENT") row.absent++;
    else row.late++;
  }

  // Exam performance by subject
  const perfBySubject = new Map<
    string,
    { code: string; name: string; count: number; totalPct: number; passed: number }
  >();
  for (const r of results) {
    if (!perfBySubject.has(r.subjectId)) {
      perfBySubject.set(r.subjectId, {
        code: r.subject.code,
        name: r.subject.name,
        count: 0,
        totalPct: 0,
        passed: 0,
      });
    }
    const s = perfBySubject.get(r.subjectId)!;
    s.count++;
    s.totalPct += r.maxMarks > 0 ? (r.marksObtained / r.maxMarks) * 100 : 0;
    if (r.isPassed) s.passed++;
  }

  return NextResponse.json({
    enrollmentReport: departments.map((d) => ({
      code: d.code,
      department: d.name,
      students: d._count.students,
      teachers: d._count.teachers,
      classes: d._count.classes,
    })),
    classOccupancy: classes.map((c) => ({
      code: c.code,
      name: c.name,
      department: c.department.name,
      enrolled: c._count.students,
      capacity: c.capacity,
    })),
    attendanceReport: Array.from(attByClass.values()).map((a) => ({
      ...a,
      rate: a.total > 0 ? Math.round(((a.present + a.late) / a.total) * 100) : 0,
    })),
    examPerformanceReport: Array.from(perfBySubject.values()).map((p) => ({
      code: p.code,
      subject: p.name,
      studentsEvaluated: p.count,
      avgPercentage: p.count > 0 ? Math.round(p.totalPct / p.count) : 0,
      passRate: p.count > 0 ? Math.round((p.passed / p.count) * 100) : 0,
    })),
    feeReport: fees.map((f) => ({
      studentId: f.student.studentId,
      studentName: f.student.fullName,
      title: f.title,
      totalAmount: f.totalAmount,
      paidAmount: f.paidAmount,
      pendingAmount: Math.max(0, f.totalAmount - f.paidAmount),
      status: f.status,
    })),
  });
}
