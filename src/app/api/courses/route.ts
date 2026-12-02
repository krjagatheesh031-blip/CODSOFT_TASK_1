import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

const courseSchema = z.object({
  code: z.string().min(2).max(30),
  title: z.string().min(3).max(160),
  description: z.string().min(5),
  category: z.string().min(2),
  durationHours: z.coerce.number().int().min(1).default(10),
  level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).default("BEGINNER"),
  instructorId: z.string().optional(),
  departmentId: z.string().optional().nullable(),
  thumbnailUrl: z.string().optional().nullable(),
});

export async function GET(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") || "";
  const search = searchParams.get("search")?.trim() || "";

  const where: Record<string, unknown> = {};
  if (session.role === "STUDENT") {
    where.isPublished = true;
    where.isApproved = true;
  } else if (session.role === "TEACHER" && session.teacherId) {
    where.instructorId = session.teacherId;
  }

  if (category) where.category = category;
  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { code: { contains: search, mode: "insensitive" } },
      { category: { contains: search, mode: "insensitive" } },
    ];
  }

  const courses = await prisma.course.findMany({
    where,
    include: {
      instructor: { select: { id: true, fullName: true } },
      department: { select: { id: true, code: true, name: true } },
      _count: { select: { modules: true, enrollments: true, resources: true, quizzes: true } },
      enrollments:
        session.role === "STUDENT" && session.studentId
          ? { where: { studentId: session.studentId } }
          : false,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ courses });
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth(["ADMIN", "TEACHER"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = courseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid course data" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const instructorId =
      session.role === "TEACHER" ? session.teacherId! : d.instructorId;
    if (!instructorId) {
      return NextResponse.json({ error: "Instructor is required" }, { status: 400 });
    }

    const course = await prisma.course.create({
      data: {
        code: d.code.toUpperCase().trim(),
        title: d.title.trim(),
        description: d.description.trim(),
        category: d.category.trim(),
        durationHours: d.durationHours,
        level: d.level,
        instructorId,
        departmentId: d.departmentId || null,
        thumbnailUrl: d.thumbnailUrl || null,
        isApproved: session.role === "ADMIN",
        isPublished: true,
      },
      include: { instructor: { select: { fullName: true } } },
    });

    return NextResponse.json({ course }, { status: 201 });
  } catch (error) {
    console.error("POST /api/courses error:", error);
    return NextResponse.json({ error: "Course code already exists" }, { status: 409 });
  }
}
