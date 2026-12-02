import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() || "";
  if (q.length < 2) {
    return NextResponse.json({ students: [], teachers: [], classes: [], departments: [] });
  }

  const [students, teachers, classes, departments] = await Promise.all([
    session.role === "STUDENT"
      ? []
      : prisma.student.findMany({
          where: {
            OR: [
              { fullName: { contains: q, mode: "insensitive" } },
              { studentId: { contains: q, mode: "insensitive" } },
            ],
          },
          select: { id: true, studentId: true, fullName: true, class: { select: { code: true } } },
          take: 5,
        }),
    session.role === "ADMIN"
      ? prisma.teacher.findMany({
          where: {
            OR: [
              { fullName: { contains: q, mode: "insensitive" } },
              { teacherId: { contains: q, mode: "insensitive" } },
            ],
          },
          select: { id: true, teacherId: true, fullName: true, subjectSpecialty: true },
          take: 5,
        })
      : [],
    prisma.class.findMany({
      where: {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { code: { contains: q, mode: "insensitive" } },
        ],
      },
      select: { id: true, code: true, name: true },
      take: 5,
    }),
    prisma.department.findMany({
      where: {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { code: { contains: q, mode: "insensitive" } },
        ],
      },
      select: { id: true, code: true, name: true },
      take: 5,
    }),
  ]);

  return NextResponse.json({ students, teachers, classes, departments });
}
