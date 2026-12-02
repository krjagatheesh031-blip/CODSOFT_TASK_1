import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { notifyUsers } from "@/lib/notifications";

const announcementSchema = z.object({
  title: z.string().min(2).max(160),
  description: z.string().min(5),
  category: z.string().default("General"),
  targetRole: z.enum(["ALL", "STUDENT", "TEACHER"]).default("ALL"),
  departmentId: z.string().optional().nullable(),
  classId: z.string().optional().nullable(),
  expiresAt: z.string().optional().nullable(),
});

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const where: Record<string, unknown> = {};
  if (session.role !== "ADMIN") {
    where.OR = [{ targetRole: "ALL" }, { targetRole: session.role }];
  }

  const announcements = await prisma.announcement.findMany({
    where,
    include: {
      department: { select: { name: true, code: true } },
      class: { select: { name: true, code: true } },
      createdBy: { select: { name: true, role: true } },
    },
    orderBy: { publishedAt: "desc" },
    take: 50,
  });

  return NextResponse.json({ announcements });
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth(["ADMIN", "TEACHER"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = announcementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid announcement" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const announcement = await prisma.announcement.create({
      data: {
        title: d.title.trim(),
        description: d.description.trim(),
        category: d.category,
        targetRole: d.targetRole,
        departmentId: d.departmentId || null,
        classId: d.classId || null,
        expiresAt: d.expiresAt ? new Date(d.expiresAt) : null,
        createdById: session.userId,
      },
    });

    // Notify target audience
    const userWhere: Record<string, unknown> = { isActive: true };
    if (d.targetRole !== "ALL") userWhere.role = d.targetRole;
    const users = await prisma.user.findMany({ where: userWhere, select: { id: true } });
    await notifyUsers(
      users.map((u) => u.id),
      {
        title: `Announcement: ${announcement.title}`,
        message: announcement.description.slice(0, 120),
        category: "ANNOUNCEMENT",
      }
    );

    return NextResponse.json({ announcement }, { status: 201 });
  } catch (error) {
    console.error("POST /api/announcements error:", error);
    return NextResponse.json({ error: "Failed to publish announcement" }, { status: 500 });
  }
}
