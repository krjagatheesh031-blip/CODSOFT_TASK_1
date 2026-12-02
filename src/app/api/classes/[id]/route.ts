import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { classSchema } from "@/lib/validations";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = classSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const { subjectIds, ...data } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      if (subjectIds) {
        await tx.classSubject.deleteMany({ where: { classId: id } });
        if (subjectIds.length > 0) {
          await tx.classSubject.createMany({
            data: subjectIds.map((subjectId) => ({
              classId: id,
              subjectId,
              teacherId: data.classTeacherId || null,
            })),
          });
        }
      }

      return tx.class.update({
        where: { id },
        data: {
          ...(data.code ? { code: data.code.toUpperCase().trim() } : {}),
          ...(data.name ? { name: data.name.trim() } : {}),
          ...(data.section ? { section: data.section.trim() } : {}),
          ...(data.academicYearId ? { academicYearId: data.academicYearId } : {}),
          ...(data.departmentId ? { departmentId: data.departmentId } : {}),
          ...(data.classTeacherId !== undefined ? { classTeacherId: data.classTeacherId || null } : {}),
          ...(data.capacity ? { capacity: data.capacity } : {}),
        },
        include: {
          academicYear: true,
          department: true,
          classTeacher: true,
          subjects: { include: { subject: true } },
          _count: { select: { students: true } },
        },
      });
    });

    return NextResponse.json({ class: updated });
  } catch (error) {
    console.error("PATCH /api/classes/[id] error:", error);
    return NextResponse.json({ error: "Failed to update class" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    await prisma.class.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/classes/[id] error:", error);
    return NextResponse.json(
      { error: "Cannot delete class with enrolled students" },
      { status: 409 }
    );
  }
}
