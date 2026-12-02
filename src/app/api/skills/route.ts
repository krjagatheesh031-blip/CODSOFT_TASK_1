import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  const { errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const skills = await prisma.skill.findMany({
    include: { _count: { select: { studentSkills: true } } },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  return NextResponse.json({ skills });
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth(["ADMIN", "STUDENT"]);
  if (errorResponse) return errorResponse;

  const body = await request.json();
  if (!body.name || !body.category) {
    return NextResponse.json({ error: "Name and category are required" }, { status: 400 });
  }

  const skill = await prisma.skill.upsert({
    where: { name: String(body.name).trim() },
    update: {},
    create: {
      name: String(body.name).trim(),
      category: body.category,
      description: body.description ? String(body.description).trim() : null,
      isStandard: session.role === "ADMIN",
    },
  });

  return NextResponse.json({ skill }, { status: 201 });
}
