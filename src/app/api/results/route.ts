import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { calculateGrade } from "@/lib/utils";

export async function GET(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const examinationId = searchParams.get("examinationId") || "";
  const classId = searchParams.get("classId") || "";
  const studentId = searchParams.get("studentId") || "";

  const where: Record<string, unknown> = {};
  if (examinationId) where.examinationId = examinationId;

  if (session.role === "STUDENT") {
    if (!session.studentId) {
      return NextResponse.json({ error: "Student profile missing" }, { status: 403 });
    }
    where.studentId = session.studentId;
  } else {
    if (studentId) where.studentId = studentId;
    if (classId) {
      where.examination = { classId };
    }
  }

  const rawResults = await prisma.examResult.findMany({
    where,
    include: {
      student: {
        select: {
          id: true,
          studentId: true,
          fullName: true,
          class: { select: { id: true, name: true, code: true } },
        },
      },
      examination: {
        select: { id: true, name: true, examType: true, examDate: true },
      },
      subject: { select: { id: true, code: true, name: true } },
    },
    orderBy: [{ examination: { examDate: "desc" } }, { student: { fullName: "asc" } }],
  });

  // Aggregate student-wise per examination
  const grouped = new Map<
    string,
    {
      key: string;
      examination: { id: string; name: string; examType: string; examDate: Date };
      student: {
        id: string;
        studentId: string;
        fullName: string;
        class: { id: string; name: string; code: string };
      };
      subjects: {
        subjectId: string;
        subjectCode: string;
        subjectName: string;
        marksObtained: number;
        maxMarks: number;
        grade: string;
        isPassed: boolean;
      }[];
      totalObtained: number;
      totalMax: number;
      percentage: number;
      overallGrade: string;
      isPassed: boolean;
    }
  >();

  for (const r of rawResults) {
    const key = `${r.examinationId}__${r.studentId}`;
    if (!grouped.has(key)) {
      grouped.set(key, {
        key,
        examination: r.examination,
        student: r.student,
        subjects: [],
        totalObtained: 0,
        totalMax: 0,
        percentage: 0,
        overallGrade: "F",
        isPassed: true,
      });
    }
    const item = grouped.get(key)!;
    item.subjects.push({
      subjectId: r.subjectId,
      subjectCode: r.subject.code,
      subjectName: r.subject.name,
      marksObtained: r.marksObtained,
      maxMarks: r.maxMarks,
      grade: r.grade,
      isPassed: r.isPassed,
    });
    item.totalObtained += r.marksObtained;
    item.totalMax += r.maxMarks;
    if (!r.isPassed) item.isPassed = false;
  }

  const summaries = Array.from(grouped.values()).map((g) => {
    const pct = g.totalMax > 0 ? Math.round((g.totalObtained / g.totalMax) * 1000) / 10 : 0;
    const { grade, isPassed } = calculateGrade(pct);
    return {
      ...g,
      percentage: pct,
      overallGrade: grade,
      isPassed: g.isPassed && isPassed,
    };
  });

  return NextResponse.json({ results: summaries, rawResults });
}
