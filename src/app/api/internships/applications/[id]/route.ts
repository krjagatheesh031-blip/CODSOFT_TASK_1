import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const body = await request.json();

  const updated = await prisma.internshipApplication.update({
    where: { id },
    data: {
      ...(body.status ? { status: body.status } : {}),
      ...(body.completionCertUrl !== undefined
        ? { completionCertUrl: body.completionCertUrl }
        : {}),
    },
    include: {
      student: { select: { userId: true } },
      internship: { select: { title: true, companyName: true } },
    },
  });

  await createNotification({
    userId: updated.student.userId,
    title: "Internship Application Updated",
    message: `Your application for ${updated.internship.title} at ${updated.internship.companyName} is now ${updated.status.replace("_", " ")}.`,
    category: "INTERNSHIP",
    link: "/student/internships",
  });

  return NextResponse.json({ application: updated });
}
