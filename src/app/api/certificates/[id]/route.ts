import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth(["ADMIN", "TEACHER"]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const body = await request.json();
  const status = body.status;
  if (status !== "APPROVED" && status !== "REJECTED") {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const existing = await prisma.certificate.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Certificate not found" }, { status: 404 });
  }

  const verificationCode =
    status === "APPROVED"
      ? existing.verificationId ||
        `EDU-VER-${new Date().getFullYear()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`
      : null;

  const updated = await prisma.$transaction(async (tx) => {
    const cert = await tx.certificate.update({
      where: { id },
      data: {
        status,
        verificationId: verificationCode ?? existing.verificationId,
        reviewedById: session.userId,
        reviewComment: body.reviewComment ? String(body.reviewComment).trim() : null,
      },
      include: { student: { select: { userId: true } } },
    });

    if (status === "APPROVED" && verificationCode) {
      await tx.certificateVerification.upsert({
        where: { certificateId: id },
        update: { verificationCode, verifiedById: session.userId },
        create: {
          certificateId: id,
          verificationCode,
          verifiedById: session.userId,
        },
      });
    }

    await tx.approvalHistory.create({
      data: {
        entityType: "Certificate",
        entityId: id,
        action: status,
        comment: body.reviewComment || null,
        actorId: session.userId,
      },
    });

    return cert;
  });

  await createNotification({
    userId: updated.student.userId,
    title: `Certificate ${status === "APPROVED" ? "Verified" : "Rejected"}`,
    message: `Your certificate "${updated.title}" was ${status.toLowerCase()}.`,
    category: "CERTIFICATE",
    link: "/student/certificates",
  });

  return NextResponse.json({ certificate: updated });
}
