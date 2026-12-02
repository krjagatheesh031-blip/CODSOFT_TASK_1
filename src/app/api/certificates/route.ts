import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";

const certSchema = z.object({
  title: z.string().min(2).max(160),
  category: z.enum([
    "INTERNSHIP",
    "COURSE_COMPLETION",
    "WORKSHOP",
    "TECHNICAL_CERTIFICATION",
    "PARTICIPATION",
    "ACADEMIC_ACHIEVEMENT",
  ]),
  issuingOrg: z.string().min(2),
  issueDate: z.string().min(1),
  expiryDate: z.string().optional().nullable(),
  fileUrl: z.string().optional().nullable(),
  studentId: z.string().optional(), // Admin issuing institutional certificate
});

export async function GET(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") || "";

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (session.role === "STUDENT" && session.studentId) {
    where.studentId = session.studentId;
  }

  const certificates = await prisma.certificate.findMany({
    where,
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
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ certificates });
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth(["STUDENT", "ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = certSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid certificate data" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const isAdminIssuing = session.role === "ADMIN" && Boolean(d.studentId);
    const targetStudentId = isAdminIssuing ? d.studentId! : session.studentId;
    if (!targetStudentId) {
      return NextResponse.json({ error: "Student is required" }, { status: 400 });
    }

    const verificationCode = isAdminIssuing
      ? `EDU-CERT-${new Date().getFullYear()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`
      : null;

    const cert = await prisma.$transaction(async (tx) => {
      const created = await tx.certificate.create({
        data: {
          studentId: targetStudentId,
          title: d.title.trim(),
          category: d.category,
          issuingOrg: isAdminIssuing ? "EduManage Institute" : d.issuingOrg.trim(),
          issueDate: new Date(d.issueDate),
          expiryDate: d.expiryDate ? new Date(d.expiryDate) : null,
          fileUrl: d.fileUrl || null,
          verificationId: verificationCode,
          isInstitutionIssued: isAdminIssuing,
          // External certificates are NEVER auto-verified
          status: isAdminIssuing ? "APPROVED" : "PENDING",
          reviewedById: isAdminIssuing ? session.userId : null,
        },
        include: { student: { select: { userId: true } } },
      });

      if (isAdminIssuing && verificationCode) {
        await tx.certificateVerification.create({
          data: {
            certificateId: created.id,
            verificationCode,
            verifiedById: session.userId,
          },
        });
      }

      return created;
    });

    if (isAdminIssuing) {
      await createNotification({
        userId: cert.student.userId,
        title: "Institutional Certificate Issued",
        message: `Certificate "${cert.title}" (${verificationCode}) has been issued.`,
        category: "CERTIFICATE",
        link: "/student/certificates",
      });
    }

    return NextResponse.json({ certificate: cert }, { status: 201 });
  } catch (error) {
    console.error("POST /api/certificates error:", error);
    return NextResponse.json({ error: "Failed to save certificate" }, { status: 500 });
  }
}
