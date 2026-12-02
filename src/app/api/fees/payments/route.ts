import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { feePaymentSchema } from "@/lib/validations";
import { logActivity } from "@/lib/activity";

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = feePaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const { feeId, amount, paymentDate, paymentMethod, transactionId, notes } =
      parsed.data;

    const fee = await prisma.fee.findUnique({
      where: { id: feeId },
      include: { student: { select: { fullName: true } } },
    });

    if (!fee) {
      return NextResponse.json({ error: "Fee record not found" }, { status: 404 });
    }

    const remaining = Math.max(0, fee.totalAmount - fee.paidAmount);
    if (amount > remaining) {
      return NextResponse.json(
        { error: `Payment exceeds remaining balance ($${remaining.toFixed(2)})` },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.feePayment.create({
        data: {
          feeId,
          amount,
          paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
          paymentMethod,
          transactionId: transactionId.trim(),
          notes: notes?.trim() || null,
        },
      });

      const newPaid = fee.paidAmount + amount;
      const newStatus =
        newPaid >= fee.totalAmount
          ? "PAID"
          : newPaid > 0
          ? "PARTIALLY_PAID"
          : "PENDING";

      const updatedFee = await tx.fee.update({
        where: { id: feeId },
        data: {
          paidAmount: newPaid,
          status: newStatus,
        },
        include: { payments: { orderBy: { paymentDate: "desc" } } },
      });

      return { payment, updatedFee };
    });

    await logActivity({
      userId: session.userId,
      action: "PAYMENT_RECORDED",
      entityType: "FeePayment",
      entityId: result.payment.id,
      description: `Recorded $${amount} payment (${transactionId}) for ${fee.student.fullName}`,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("POST /api/fees/payments error:", error);
    return NextResponse.json(
      { error: "Transaction ID already exists or failed to record payment" },
      { status: 409 }
    );
  }
}
