import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { teacherUpdateSchema } from "@/lib/validations";
import { logActivity } from "@/lib/activity";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAuth(["ADMIN", "TEACHER"]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const teacher = await prisma.teacher.findUnique({
    where: { id },
    include: {
      department: true,
      classes: { include: { _count: { select: { students: true } } } },
      subjects: true,
    },
  });

  if (!teacher) {
    return NextResponse.json({ error: "Teacher not found" }, { status: 404 });
  }

  return NextResponse.json({ teacher });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = teacherUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const existing = await prisma.teacher.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Teacher not found" }, { status: 404 });
    }

    const data = parsed.data;
    const updated = await prisma.$transaction(async (tx) => {
      if (data.fullName || data.email || data.status) {
        await tx.user.update({
          where: { id: existing.userId },
          data: {
            ...(data.fullName ? { name: data.fullName.trim() } : {}),
            ...(data.email ? { email: data.email.toLowerCase().trim() } : {}),
            ...(data.status ? { isActive: data.status !== "INACTIVE" } : {}),
          },
        });
      }

      return tx.teacher.update({
        where: { id },
        data: {
          ...(data.teacherId ? { teacherId: data.teacherId.trim() } : {}),
          ...(data.fullName ? { fullName: data.fullName.trim() } : {}),
          ...(data.email ? { email: data.email.toLowerCase().trim() } : {}),
          ...(data.phone ? { phone: data.phone.trim() } : {}),
          ...(data.qualification ? { qualification: data.qualification.trim() } : {}),
          ...(data.subjectSpecialty ? { subjectSpecialty: data.subjectSpecialty.trim() } : {}),
          ...(data.departmentId ? { departmentId: data.departmentId } : {}),
          ...(data.joiningDate ? { joiningDate: new Date(data.joiningDate) } : {}),
          ...(data.status ? { status: data.status } : {}),
        },
        include: {
          department: { select: { id: true, name: true, code: true } },
        },
      });
    });

    await logActivity({
      userId: session.userId,
      action: "TEACHER_UPDATED",
      entityType: "Teacher",
      entityId: updated.id,
      description: `Updated teacher ${updated.fullName} (${updated.teacherId})`,
    });

    return NextResponse.json({ teacher: updated });
  } catch (error) {
    console.error("PATCH /api/teachers/[id] error:", error);
    return NextResponse.json({ error: "Failed to update teacher" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const existing = await prisma.teacher.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Teacher not found" }, { status: 404 });
    }

    await prisma.user.delete({ where: { id: existing.userId } });

    await logActivity({
      userId: session.userId,
      action: "TEACHER_DELETED",
      entityType: "Teacher",
      entityId: id,
      description: `Deleted teacher ${existing.fullName} (${existing.teacherId})`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/teachers/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete teacher" }, { status: 500 });
  }
}
