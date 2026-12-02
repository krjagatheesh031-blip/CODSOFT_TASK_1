import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth(["STUDENT"]);
  if (errorResponse) return errorResponse;
  if (!session.studentId) {
    return NextResponse.json({ error: "Student profile missing" }, { status: 403 });
  }

  const { id: courseId } = await context.params;
  const body = await request.json();

  // Quiz attempt
  if (body.quizId && Array.isArray(body.answers)) {
    const quiz = await prisma.quiz.findUnique({
      where: { id: String(body.quizId) },
      include: { questions: { orderBy: { orderIndex: "asc" } } },
    });
    if (!quiz) return NextResponse.json({ error: "Quiz not found" }, { status: 404 });

    let correct = 0;
    quiz.questions.forEach((q, idx) => {
      if (Number(body.answers[idx]) === q.correctIndex) correct++;
    });
    const scorePct =
      quiz.questions.length > 0
        ? Math.round((correct / quiz.questions.length) * 100)
        : 0;
    const passed = scorePct >= quiz.passingPct;

    const attempt = await prisma.quizAttempt.create({
      data: {
        quizId: quiz.id,
        studentId: session.studentId,
        scorePct,
        passed,
        answers: body.answers.map(Number),
      },
    });

    return NextResponse.json({ attempt });
  }

  // Lesson completion toggle
  if (body.lessonId) {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: { modules: { include: { lessons: { select: { id: true } } } } },
    });
    if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });

    const allLessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
    const enrollment = await prisma.courseEnrollment.findUnique({
      where: { courseId_studentId: { courseId, studentId: session.studentId } },
    });
    if (!enrollment) {
      return NextResponse.json({ error: "Enroll in course first" }, { status: 400 });
    }

    const set = new Set(enrollment.completedLessonIds);
    if (set.has(body.lessonId)) set.delete(body.lessonId);
    else set.add(body.lessonId);

    const completedIds = Array.from(set);
    const progressPct =
      allLessonIds.length > 0
        ? Math.round((completedIds.length / allLessonIds.length) * 100)
        : 0;
    const isCompleted = progressPct === 100 && allLessonIds.length > 0;

    const updated = await prisma.courseEnrollment.update({
      where: { id: enrollment.id },
      data: {
        completedLessonIds: completedIds,
        progressPct,
        isCompleted,
        completedAt: isCompleted ? new Date() : null,
      },
    });

    if (isCompleted && !enrollment.isCompleted) {
      await createNotification({
        userId: session.userId,
        title: "Course Completed!",
        message: `You completed "${course.title}". Your completion record is ready for certificate issuance.`,
        category: "LMS",
        link: "/student/certificates",
      });
    }

    return NextResponse.json({ enrollment: updated });
  }

  return NextResponse.json({ error: "Invalid progress request" }, { status: 400 });
}
