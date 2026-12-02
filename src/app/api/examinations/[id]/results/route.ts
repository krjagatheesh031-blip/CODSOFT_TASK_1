import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { examResultsBulkSchema } from "@/lib/validations";
import { calculateGrade } from "@/lib/utils";
import { logActivity } from "@/lib/activity";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth(["ADMIN", "TEACHER"]);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = examResultsBulkSchema.safeParse({ ...body, examinationId: id });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const exam = await prisma.examination.findUnique({
      where: { id },
      include: { subjects: true },
    });
    if (!exam) {
      return NextResponse.json({ error: "Examination not found" }, { status: 404 });
    }

    const examSub = exam.subjects.find((s) => s.subjectId === parsed.data.subjectId);
    const maxMarks = examSub?.maxMarks ?? exam.maxMarks;

    for (const entry of parsed.data.entries) {
      if (entry.marksObtained > maxMarks) {
        return NextResponse.json(
          { error: `Marks cannot exceed maximum marks (${maxMarks})` },
          { status: 400 }
        );
      }
    }

    await prisma.$transaction(
      parsed.data.entries.map((entry) => {
        const pct = maxMarks > 0 ? (entry.marksObtained / maxMarks) * 100 : 0;
        const { grade, isPassed } = calculateGrade(pct);
        return prisma.examResult.upsert({
          where: {
            examinationId_studentId_subjectId: {
              examinationId: id,
              studentId: entry.studentId,
              subjectId: parsed.data.subjectId,
            },
          },
          update: {
            marksObtained: entry.marksObtained,
            maxMarks,
            grade,
            isPassed,
            remarks: entry.remarks || null,
          },
          create: {
            examinationId: id,
            studentId: entry.studentId,
            subjectId: parsed.data.subjectId,
            marksObtained: entry.marksObtained,
            maxMarks,
            grade,
            isPassed,
            remarks: entry.remarks || null,
          },
        });
      })
    );

    await logActivity({
      userId: session.userId,
      action: "RESULTS_ENTERED",
      entityType: "Examination",
      entityId: id,
      description: `Entered marks for ${parsed.data.entries.length} students in "${exam.name}"`,
    });

    return NextResponse.json({ success: true, count: parsed.data.entries.length });
  } catch (error) {
    console.error("POST /api/examinations/[id]/results error:", error);
    return NextResponse.json({ error: "Failed to save exam results" }, { status: 500 });
  }
}
