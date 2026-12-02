import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { subjectSchema } from "@/lib/validations";

export async function GET() {
  const { errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const subjects = await prisma.subject.findMany({
    include: {
      department: { select: { id: true, name: true, code: true } },
      teacher: { select: { id: true, fullName: true } },
    },
    orderBy: { code: "asc" },
  });

  return NextResponse.json({ subjects });
}

export async function POST(request: Request) {
  const { errorResponse } = await requireAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = subjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const subject = await prisma.subject.create({
      data: {
        code: parsed.data.code.toUpperCase().trim(),
        name: parsed.data.name.trim(),
        credits: parsed.data.credits,
        departmentId: parsed.data.departmentId,
        teacherId: parsed.data.teacherId || null,
      },
      include: {
        department: true,
        teacher: true,
      },
    });

    return NextResponse.json({ subject }, { status: 201 });
  } catch (error) {
    console.error("POST /api/subjects error:", error);
    return NextResponse.json({ error: "Subject code already exists" }, { status: 409 });
  }
}
