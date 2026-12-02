import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { teacherCreateSchema } from "@/lib/validations";
import { logActivity } from "@/lib/activity";

export async function GET(request: Request) {
  const { errorResponse } = await requireAuth(["ADMIN", "TEACHER"]);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const departmentId = searchParams.get("departmentId") || "";
    const status = searchParams.get("status") || "";

    const where: Record<string, unknown> = {};
    if (departmentId) where.departmentId = departmentId;
    if (status === "ACTIVE" || status === "ON_LEAVE" || status === "INACTIVE") {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: "insensitive" } },
        { teacherId: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { subjectSpecialty: { contains: search, mode: "insensitive" } },
      ];
    }

    const teachers = await prisma.teacher.findMany({
      where,
      include: {
        department: { select: { id: true, name: true, code: true } },
        classes: { select: { id: true, name: true, code: true } },
        subjects: { select: { id: true, name: true, code: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ teachers });
  } catch (error) {
    console.error("GET /api/teachers error:", error);
    return NextResponse.json({ error: "Failed to fetch teachers" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = teacherCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const emailLower = data.email.toLowerCase().trim();

    const existingUser = await prisma.user.findUnique({ where: { email: emailLower } });
    if (existingUser) {
      return NextResponse.json({ error: "Email already exists" }, { status: 409 });
    }

    const existingTid = await prisma.teacher.findUnique({
      where: { teacherId: data.teacherId.trim() },
    });
    if (existingTid) {
      return NextResponse.json({ error: "Teacher ID already exists" }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(data.password || "Teacher@123", 10);

    const teacher = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: emailLower,
          passwordHash,
          name: data.fullName.trim(),
          role: "TEACHER",
          isActive: data.status !== "INACTIVE",
        },
      });

      return tx.teacher.create({
        data: {
          teacherId: data.teacherId.trim(),
          userId: user.id,
          fullName: data.fullName.trim(),
          email: emailLower,
          phone: data.phone.trim(),
          qualification: data.qualification.trim(),
          subjectSpecialty: data.subjectSpecialty.trim(),
          departmentId: data.departmentId,
          joiningDate: data.joiningDate ? new Date(data.joiningDate) : new Date(),
          status: data.status,
        },
        include: {
          department: { select: { id: true, name: true, code: true } },
        },
      });
    });

    await logActivity({
      userId: session.userId,
      action: "TEACHER_CREATED",
      entityType: "Teacher",
      entityId: teacher.id,
      description: `Added teacher ${teacher.fullName} (${teacher.teacherId})`,
    });

    return NextResponse.json({ teacher }, { status: 201 });
  } catch (error) {
    console.error("POST /api/teachers error:", error);
    return NextResponse.json({ error: "Failed to create teacher" }, { status: 500 });
  }
}
