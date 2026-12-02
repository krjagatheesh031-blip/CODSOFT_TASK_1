import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const examination = await prisma.examination.findUnique({
    where: { id },
    include: {
      class: {
        include: {
          students: {
            where: { status: "ACTIVE" },
            orderBy: { fullName: "asc" },
            select: { id: true, studentId: true, fullName: true },
          },
        },
      },
      academicYear: true,
      subjects: { include: { subject: true } },
      results: {
        include: {
          student: { select: { id: true, studentId: true, fullName: true } },
          subject: { select: { id: true, code: true, name: true } },
        },
      },
    },
  });

  if (!examination) {
    return NextResponse.json({ error: "Examination not found" }, { status: 404 });
  }

  return NextResponse.json({ examination });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  await prisma.examination.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
