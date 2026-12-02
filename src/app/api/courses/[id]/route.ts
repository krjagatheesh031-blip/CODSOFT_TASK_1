import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const course = await prisma.course.findUnique({
    where: { id },
    include: {
      instructor: { select: { id: true, fullName: true, email: true } },
      department: { select: { id: true, name: true } },
      modules: {
        orderBy: { orderIndex: "asc" },
        include: { lessons: { orderBy: { orderIndex: "asc" } } },
      },
      resources: { orderBy: { createdAt: "desc" } },
      quizzes: {
        include: {
          questions: { orderBy: { orderIndex: "asc" } },
          attempts:
            session.role === "STUDENT" && session.studentId
              ? { where: { studentId: session.studentId }, orderBy: { attemptedAt: "desc" } }
              : false,
        },
      },
      enrollments:
        session.role === "STUDENT" && session.studentId
          ? { where: { studentId: session.studentId } }
          : { include: { student: { select: { id: true, studentId: true, fullName: true } } } },
    },
  });

  if (!course) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }

  return NextResponse.json({ course });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth(["ADMIN", "TEACHER"]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const existing = await prisma.course.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Course not found" }, { status: 404 });

  if (session.role === "TEACHER" && existing.instructorId !== session.teacherId) {
    return NextResponse.json({ error: "Forbidden: not course owner" }, { status: 403 });
  }

  const body = await request.json();

  // Add module
  if (body.action === "ADD_MODULE") {
    const mod = await prisma.courseModule.create({
      data: {
        courseId: id,
        title: String(body.title).trim(),
        description: body.description ? String(body.description).trim() : null,
        orderIndex: Number(body.orderIndex || 1),
      },
    });
    return NextResponse.json({ module: mod }, { status: 201 });
  }

  // Add lesson
  if (body.action === "ADD_LESSON") {
    const lesson = await prisma.courseLesson.create({
      data: {
        moduleId: String(body.moduleId),
        title: String(body.title).trim(),
        content: body.content ? String(body.content).trim() : null,
        videoUrl: body.videoUrl ? String(body.videoUrl).trim() : null,
        durationMins: Number(body.durationMins || 15),
        orderIndex: Number(body.orderIndex || 1),
      },
    });
    return NextResponse.json({ lesson }, { status: 201 });
  }

  // Add resource
  if (body.action === "ADD_RESOURCE") {
    const res = await prisma.learningResource.create({
      data: {
        courseId: id,
        uploadedById: session.teacherId || null,
        title: String(body.title).trim(),
        description: body.description ? String(body.description).trim() : null,
        resourceType: body.resourceType || "PDF",
        fileUrl: String(body.fileUrl).trim(),
        fileName: body.fileName || null,
        fileSize: body.fileSize ? Number(body.fileSize) : null,
      },
    });
    return NextResponse.json({ resource: res }, { status: 201 });
  }

  // Add quiz
  if (body.action === "ADD_QUIZ") {
    const quiz = await prisma.quiz.create({
      data: {
        courseId: id,
        title: String(body.title).trim(),
        description: body.description ? String(body.description).trim() : null,
        timeLimitMins: Number(body.timeLimitMins || 15),
        passingPct: Number(body.passingPct || 60),
        questions: {
          create: (body.questions || []).map(
            (q: { question: string; options: string[]; correctIndex: number }, idx: number) => ({
              question: q.question,
              options: q.options,
              correctIndex: Number(q.correctIndex),
              orderIndex: idx + 1,
            })
          ),
        },
      },
      include: { questions: true },
    });
    return NextResponse.json({ quiz }, { status: 201 });
  }

  // Admin approval / publish toggle
  const updated = await prisma.course.update({
    where: { id },
    data: {
      ...(typeof body.isApproved === "boolean" && session.role === "ADMIN"
        ? { isApproved: body.isApproved }
        : {}),
      ...(typeof body.isPublished === "boolean" ? { isPublished: body.isPublished } : {}),
    },
  });

  return NextResponse.json({ course: updated });
}
