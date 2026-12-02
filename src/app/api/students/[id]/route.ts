import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { studentUpdateSchema } from "@/lib/validations";
import { logActivity } from "@/lib/activity";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;

    if (session.role === "STUDENT" && session.studentId !== id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const student = await prisma.student.findUnique({
      where: { id },
      include: {
        class: {
          include: {
            academicYear: true,
            classTeacher: { select: { id: true, fullName: true, email: true } },
          },
        },
        department: true,
        attendances: {
          orderBy: { date: "desc" },
          take: 60,
        },
        examResults: {
          include: {
            examination: { select: { id: true, name: true, examDate: true, examType: true } },
            subject: { select: { id: true, code: true, name: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        fees: {
          include: {
            academicYear: { select: { name: true } },
            payments: { orderBy: { paymentDate: "desc" } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    if (session.role === "TEACHER" && session.teacherId) {
      const teaches = await prisma.class.findFirst({
        where: {
          id: student.classId,
          OR: [
            { classTeacherId: session.teacherId },
            { subjects: { some: { teacherId: session.teacherId } } },
          ],
        },
      });
      if (!teaches) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    return NextResponse.json({ student });
  } catch (error) {
    console.error("GET /api/students/[id] error:", error);
    return NextResponse.json({ error: "Failed to fetch student" }, { status: 500 });
  }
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
    const parsed = studentUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const existing = await prisma.student.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const data = parsed.data;
    const updated = await prisma.$transaction(async (tx) => {
      if (data.fullName || data.email || data.status) {
        await tx.user.update({
          where: { id: existing.userId },
          data: {
            ...(data.fullName ? { name: data.fullName.trim() } : {}),
            ...(data.email ? { email: data.email.toLowerCase().trim() } : {}),
            ...(data.status ? { isActive: data.status === "ACTIVE" } : {}),
          },
        });
      }

      return tx.student.update({
        where: { id },
        data: {
          ...(data.studentId ? { studentId: data.studentId.trim() } : {}),
          ...(data.fullName ? { fullName: data.fullName.trim() } : {}),
          ...(data.profilePhoto !== undefined ? { profilePhoto: data.profilePhoto } : {}),
          ...(data.email ? { email: data.email.toLowerCase().trim() } : {}),
          ...(data.phone ? { phone: data.phone.trim() } : {}),
          ...(data.dateOfBirth ? { dateOfBirth: new Date(data.dateOfBirth) } : {}),
          ...(data.gender ? { gender: data.gender } : {}),
          ...(data.address ? { address: data.address.trim() } : {}),
          ...(data.classId ? { classId: data.classId } : {}),
          ...(data.departmentId ? { departmentId: data.departmentId } : {}),
          ...(data.admissionDate ? { admissionDate: new Date(data.admissionDate) } : {}),
          ...(data.parentName ? { parentName: data.parentName.trim() } : {}),
          ...(data.parentContact ? { parentContact: data.parentContact.trim() } : {}),
          ...(data.status ? { status: data.status } : {}),
        },
        include: {
          class: { select: { id: true, name: true, code: true } },
          department: { select: { id: true, name: true, code: true } },
        },
      });
    });

    await logActivity({
      userId: session.userId,
      action: "STUDENT_UPDATED",
      entityType: "Student",
      entityId: updated.id,
      description: `Updated student ${updated.fullName} (${updated.studentId})`,
    });

    return NextResponse.json({ student: updated });
  } catch (error) {
    console.error("PATCH /api/students/[id] error:", error);
    return NextResponse.json({ error: "Failed to update student" }, { status: 500 });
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
    const existing = await prisma.student.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    await prisma.user.delete({ where: { id: existing.userId } });

    await logActivity({
      userId: session.userId,
      action: "STUDENT_DELETED",
      entityType: "Student",
      entityId: id,
      description: `Deleted student ${existing.fullName} (${existing.studentId})`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/students/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete student" }, { status: 500 });
  }
}
