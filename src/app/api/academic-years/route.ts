import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  const { errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const academicYears = await prisma.academicYear.findMany({
    orderBy: { startDate: "desc" },
  });
  return NextResponse.json({ academicYears });
}

export async function POST(request: Request) {
  const { errorResponse } = await requireAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    if (!body.name || !body.startDate || !body.endDate) {
      return NextResponse.json({ error: "Name, startDate, and endDate are required" }, { status: 400 });
    }

    const year = await prisma.$transaction(async (tx) => {
      if (body.isCurrent) {
        await tx.academicYear.updateMany({ data: { isCurrent: false } });
      }
      return tx.academicYear.create({
        data: {
          name: String(body.name).trim(),
          startDate: new Date(body.startDate),
          endDate: new Date(body.endDate),
          isCurrent: Boolean(body.isCurrent),
        },
      });
    });

    return NextResponse.json({ academicYear: year }, { status: 201 });
  } catch (error) {
    console.error("POST /api/academic-years error:", error);
    return NextResponse.json({ error: "Failed to create academic year" }, { status: 500 });
  }
}
