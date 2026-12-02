import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { feeSchema } from "@/lib/validations";
import { logActivity } from "@/lib/activity";

export async function GET(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") || "";
  const studentId = searchParams.get("studentId") || "";
  const search = searchParams.get("search")?.trim() || "";

  const where: Record<string, unknown> = {};

  if (session.role === "STUDENT") {
    if (!session.studentId) {
      return NextResponse.json({ error: "Student profile missing" }, { status: 403 });
    }
    where.studentId = session.studentId;
  } else {
    if (studentId) where.studentId = studentId;
    if (search) {
      where.student = {
        OR: [
          { fullName: { contains: search, mode: "insensitive" } },
          { studentId: { contains: search, mode: "insensitive" } },
        ],
      };
    }
  }

  if (status === "PAID" || status === "PARTIALLY_PAID" || status === "PENDING") {
    where.status = status;
  }

  const fees = await prisma.fee.findMany({
    where,
    include: {
      student: {
        select: {
          id: true,
          studentId: true,
          fullName: true,
          email: true,
          class: { select: { name: true, code: true } },
        },
      },
      academicYear: { select: { id: true, name: true } },
      payments: { orderBy: { paymentDate: "desc" } },
    },
    orderBy: { createdAt: "desc" },
  });

  const summary = {
    totalAmount: fees.reduce((acc, f) => acc + f.totalAmount, 0),
    paidAmount: fees.reduce((acc, f) => acc + f.paidAmount, 0),
    pendingAmount: fees.reduce((acc, f) => acc + Math.max(0, f.totalAmount - f.paidAmount), 0),
    paidCount: fees.filter((f) => f.status === "PAID").length,
    partialCount: fees.filter((f) => f.status === "PARTIALLY_PAID").length,
    pendingCount: fees.filter((f) => f.status === "PENDING").length,
  };

  return NextResponse.json({ fees, summary });
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = feeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const fee = await prisma.fee.create({
      data: {
        studentId: parsed.data.studentId,
        academicYearId: parsed.data.academicYearId,
        title: parsed.data.title.trim(),
        totalAmount: parsed.data.totalAmount,
        paidAmount: 0,
        dueDate: new Date(parsed.data.dueDate),
        status: "PENDING",
        description: parsed.data.description?.trim() || null,
      },
      include: {
        student: { select: { fullName: true, studentId: true } },
      },
    });

    await logActivity({
      userId: session.userId,
      action: "FEE_ASSIGNED",
      entityType: "Fee",
      entityId: fee.id,
      description: `Assigned "${fee.title}" ($${fee.totalAmount}) to ${fee.student.fullName}`,
    });

    return NextResponse.json({ fee }, { status: 201 });
  } catch (error) {
    console.error("POST /api/fees error:", error);
    return NextResponse.json({ error: "Failed to assign fee" }, { status: 500 });
  }
}
