import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { departmentSchema } from "@/lib/validations";
import { logActivity } from "@/lib/activity";

export async function GET() {
  const { errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const departments = await prisma.department.findMany({
    include: {
      _count: {
        select: {
          students: true,
          teachers: true,
          classes: true,
          subjects: true,
        },
      },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ departments });
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = departmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const department = await prisma.department.create({
      data: {
        code: parsed.data.code.toUpperCase().trim(),
        name: parsed.data.name.trim(),
        description: parsed.data.description?.trim() || null,
        headName: parsed.data.headName?.trim() || null,
      },
    });

    await logActivity({
      userId: session.userId,
      action: "DEPARTMENT_CREATED",
      entityType: "Department",
      entityId: department.id,
      description: `Created department ${department.name} (${department.code})`,
    });

    return NextResponse.json({ department }, { status: 201 });
  } catch (error) {
    console.error("POST /api/departments error:", error);
    return NextResponse.json({ error: "Department code or name already exists" }, { status: 409 });
  }
}
