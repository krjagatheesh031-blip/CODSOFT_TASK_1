import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code")?.trim();
  if (!code) {
    return NextResponse.json({ error: "Verification code is required" }, { status: 400 });
  }

  const cert = await prisma.certificate.findFirst({
    where: {
      verificationId: { equals: code, mode: "insensitive" },
      status: "APPROVED",
    },
    include: {
      student: {
        select: {
          studentId: true,
          fullName: true,
          department: { select: { name: true } },
        },
      },
    },
  });

  if (!cert) {
    return NextResponse.json({ valid: false, error: "No verified certificate found for this ID" }, { status: 404 });
  }

  return NextResponse.json({ valid: true, certificate: cert });
}
