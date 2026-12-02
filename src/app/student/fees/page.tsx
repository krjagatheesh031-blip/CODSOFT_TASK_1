"use client";

import { useEffect, useState } from "react";
import { CreditCard } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";

interface FeeRow {
  id: string;
  title: string;
  totalAmount: number;
  paidAmount: number;
  dueDate: string;
  status: string;
  academicYear: { name: string };
  payments: {
    id: string;
    amount: number;
    paymentDate: string;
    paymentMethod: string;
    transactionId: string;
  }[];
}

export default function StudentFeesPage() {
  const [fees, setFees] = useState<FeeRow[]>([]);
  const [summary, setSummary] = useState({ totalAmount: 0, paidAmount: 0, pendingAmount: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/fees")
      .then((r) => r.json())
      .then((d) => {
        setFees(d.fees || []);
        if (d.summary) setSummary(d.summary);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Fees</h1>
        <p className="text-sm text-slate-500">Tuition fee statements and payment history</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Total Fee</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {formatCurrency(summary.totalAmount)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Paid Amount</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600">
              {formatCurrency(summary.paidAmount)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Pending Balance</p>
            <p className="mt-1 text-2xl font-bold text-amber-600">
              {formatCurrency(summary.pendingAmount)}
            </p>
          </CardContent>
        </Card>
      </div>

      {loading ? (
        <div className="h-32 animate-pulse rounded-xl bg-slate-200/70" />
      ) : (
        <div className="space-y-4">
          {fees.map((f) => (
            <Card key={f.id}>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <CreditCard className="h-4 w-4 text-indigo-600" />
                    {f.title}
                  </CardTitle>
                  <p className="text-xs text-slate-500">
                    AY {f.academicYear.name} · Due {formatDate(f.dueDate)}
                  </p>
                </div>
                <Badge
                  variant={
                    f.status === "PAID"
                      ? "success"
                      : f.status === "PARTIALLY_PAID"
                      ? "warning"
                      : "destructive"
                  }
                >
                  {f.status.replace("_", " ")}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex gap-6 text-xs">
                  <span>
                    Total: <strong>{formatCurrency(f.totalAmount)}</strong>
                  </span>
                  <span>
                    Paid: <strong className="text-emerald-600">{formatCurrency(f.paidAmount)}</strong>
                  </span>
                  <span>
                    Pending:{" "}
                    <strong className="text-amber-600">
                      {formatCurrency(Math.max(0, f.totalAmount - f.paidAmount))}
                    </strong>
                  </span>
                </div>
                {f.payments.length > 0 && (
                  <div className="space-y-1.5 border-t border-slate-100 pt-2">
                    <p className="text-xs font-medium text-slate-500">Payment Transactions</p>
                    {f.payments.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
                      >
                        <span>
                          {p.transactionId} · {p.paymentMethod.replace("_", " ")} ·{" "}
                          {formatDate(p.paymentDate)}
                        </span>
                        <span className="font-semibold text-emerald-600">
                          +{formatCurrency(p.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
