import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { studentCreateSchema } from "@/lib/validations";
import { logActivity } from "@/lib/activity";

export async function GET(request: Request) {
  const { session, errorResponse } = await requireAuth(["ADMIN", "TEACHER"]);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const classId = searchParams.get("classId") || "";
    const departmentId = searchParams.get("departmentId") || "";
    const status = searchParams.get("status") || "";
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") === "asc" ? "asc" : "desc";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "10", 10)));

    const where: Record<string, unknown> = {};

    if (session.role === "TEACHER" && session.teacherId) {
      const teacherClasses = await prisma.class.findMany({
        where: {
          OR: [
            { classTeacherId: session.teacherId },
            { subjects: { some: { teacherId: session.teacherId } } },
          ],
        },
        select: { id: true },
      });
      const allowedIds = teacherClasses.map((c) => c.id);
      where.classId = classId && allowedIds.includes(classId) ? classId : { in: allowedIds };
    } else if (classId) {
      where.classId = classId;
    }

    if (departmentId) where.departmentId = departmentId;
    if (status === "ACTIVE" || status === "INACTIVE") where.status = status;

    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: "insensitive" } },
        { studentId: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
      ];
    }

    const allowedSortFields = ["fullName", "studentId", "admissionDate", "createdAt", "status"];
    const orderField = allowedSortFields.includes(sortBy) ? sortBy : "createdAt";

    const [total, students] = await Promise.all([
      prisma.student.count({ where }),
      prisma.student.findMany({
        where,
        include: {
          class: { select: { id: true, name: true, code: true, section: true } },
          department: { select: { id: true, name: true, code: true } },
        },
        orderBy: { [orderField]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      students,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("GET /api/students error:", error);
    return NextResponse.json({ error: "Failed to fetch students" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = studentCreateSchema.safeParse(body);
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
      return NextResponse.json(
        { error: "A user with this email already exists" },
        { status: 409 }
      );
    }

    const existingStudentId = await prisma.student.findUnique({
      where: { studentId: data.studentId.trim() },
    });
    if (existingStudentId) {
      return NextResponse.json(
        { error: "A student with this Student ID already exists" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(data.password || "Student@123", 10);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: emailLower,
          passwordHash,
          name: data.fullName.trim(),
          role: "STUDENT",
          isActive: data.status === "ACTIVE",
        },
      });

      return tx.student.create({
        data: {
          studentId: data.studentId.trim(),
          userId: user.id,
          fullName: data.fullName.trim(),
          profilePhoto: data.profilePhoto || null,
          email: emailLower,
          phone: data.phone.trim(),
          dateOfBirth: new Date(data.dateOfBirth),
          gender: data.gender,
          address: data.address.trim(),
          classId: data.classId,
          departmentId: data.departmentId,
          admissionDate: data.admissionDate ? new Date(data.admissionDate) : new Date(),
          parentName: data.parentName.trim(),
          parentContact: data.parentContact.trim(),
          status: data.status,
        },
        include: {
          class: { select: { id: true, name: true, code: true } },
          department: { select: { id: true, name: true, code: true } },
        },
      });
    });

    await logActivity({
      userId: session.userId,
      action: "STUDENT_CREATED",
      entityType: "Student",
      entityId: created.id,
      description: `Added student ${created.fullName} (${created.studentId})`,
    });

    return NextResponse.json({ student: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/students error:", error);
    return NextResponse.json({ error: "Failed to create student" }, { status: 500 });
  }
}
