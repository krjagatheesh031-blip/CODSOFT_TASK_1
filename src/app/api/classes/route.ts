import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { classSchema } from "@/lib/validations";
import { logActivity } from "@/lib/activity";

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const where =
    session.role === "TEACHER" && session.teacherId
      ? {
          OR: [
            { classTeacherId: session.teacherId },
            { subjects: { some: { teacherId: session.teacherId } } },
          ],
        }
      : {};

  const classes = await prisma.class.findMany({
    where,
    include: {
      academicYear: { select: { id: true, name: true, isCurrent: true } },
      department: { select: { id: true, name: true, code: true } },
      classTeacher: { select: { id: true, fullName: true, teacherId: true } },
      subjects: {
        include: {
          subject: { select: { id: true, code: true, name: true } },
          teacher: { select: { id: true, fullName: true } },
        },
      },
      _count: { select: { students: true } },
    },
    orderBy: { code: "asc" },
  });

  return NextResponse.json({ classes });
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = classSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const { subjectIds, ...data } = parsed.data;

    const created = await prisma.class.create({
      data: {
        code: data.code.toUpperCase().trim(),
        name: data.name.trim(),
        section: data.section.trim(),
        academicYearId: data.academicYearId,
        departmentId: data.departmentId,
        classTeacherId: data.classTeacherId || null,
        capacity: data.capacity,
        ...(subjectIds && subjectIds.length > 0
          ? {
              subjects: {
                create: subjectIds.map((subjectId) => ({
                  subjectId,
                  teacherId: data.classTeacherId || null,
                })),
              },
            }
          : {}),
      },
      include: {
        academicYear: true,
        department: true,
        classTeacher: true,
        _count: { select: { students: true } },
      },
    });

    await logActivity({
      userId: session.userId,
      action: "CLASS_CREATED",
      entityType: "Class",
      entityId: created.id,
      description: `Created class ${created.name} (${created.code})`,
    });

    return NextResponse.json({ class: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/classes error:", error);
    return NextResponse.json({ error: "Class code already exists or invalid data" }, { status: 409 });
  }
}
