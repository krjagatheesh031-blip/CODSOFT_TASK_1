import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

const internshipSchema = z.object({
  title: z.string().min(2).max(160),
  companyName: z.string().min(2),
  companyWebsite: z.string().optional().nullable(),
  location: z.string().min(2),
  isRemote: z.boolean().default(false),
  stipend: z.string().optional().nullable(),
  duration: z.string().min(2),
  description: z.string().min(5),
  requiredSkills: z.array(z.string()).default([]),
  eligibility: z.string().min(2),
  deadline: z.string().min(1),
});

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const internships = await prisma.internship.findMany({
    where: session.role === "STUDENT" ? { isActive: true } : {},
    include: {
      applications:
        session.role === "STUDENT" && session.studentId
          ? { where: { studentId: session.studentId } }
          : {
              include: {
                student: {
                  select: {
                    id: true,
                    studentId: true,
                    fullName: true,
                    class: { select: { code: true } },
                  },
                },
              },
            },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ internships });
}

export async function POST(request: Request) {
  const { errorResponse } = await requireAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = internshipSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid internship data" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const internship = await prisma.internship.create({
      data: {
        title: d.title.trim(),
        companyName: d.companyName.trim(),
        companyWebsite: d.companyWebsite || null,
        location: d.location.trim(),
        isRemote: d.isRemote,
        stipend: d.stipend || null,
        duration: d.duration.trim(),
        description: d.description.trim(),
        requiredSkills: d.requiredSkills,
        eligibility: d.eligibility.trim(),
        deadline: new Date(d.deadline),
      },
    });

    return NextResponse.json({ internship }, { status: 201 });
  } catch (error) {
    console.error("POST /api/internships error:", error);
    return NextResponse.json({ error: "Failed to create internship" }, { status: 500 });
  }
}
