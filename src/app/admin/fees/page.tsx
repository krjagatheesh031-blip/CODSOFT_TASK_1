"use client";

import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { Plus, CreditCard, Search, Receipt, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils";

interface FeePaymentRow {
  id: string;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  transactionId: string;
  notes: string | null;
}

interface FeeRow {
  id: string;
  title: string;
  totalAmount: number;
  paidAmount: number;
  dueDate: string;
  status: "PAID" | "PARTIALLY_PAID" | "PENDING";
  student: {
    id: string;
    studentId: string;
    fullName: string;
    class: { code: string };
  };
  academicYear: { name: string };
  payments: FeePaymentRow[];
}

export default function FeesPage() {
  const [fees, setFees] = useState<FeeRow[]>([]);
  const [summary, setSummary] = useState({
    totalAmount: 0,
    paidAmount: 0,
    pendingAmount: 0,
    paidCount: 0,
    partialCount: 0,
    pendingCount: 0,
  });
  const [students, setStudents] = useState<{ id: string; studentId: string; fullName: string }[]>([]);
  const [years, setYears] = useState<{ id: string; name: string }[]>([]);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [assignOpen, setAssignOpen] = useState(false);
  const [assignForm, setAssignForm] = useState({
    studentId: "",
    academicYearId: "",
    title: "Tuition & Lab Fee",
    totalAmount: 2500,
    dueDate: new Date().toISOString().slice(0, 10),
  });

  const [payFee, setPayFee] = useState<FeeRow | null>(null);
  const [payForm, setPayForm] = useState({
    amount: "",
    paymentMethod: "BANK_TRANSFER",
    transactionId: "",
    notes: "",
  });

  const [historyFee, setHistoryFee] = useState<FeeRow | null>(null);
  const [saving, setSaving] = useState(false);

  const loadFees = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (status) params.set("status", status);
      if (search.trim()) params.set("search", search.trim());
      const res = await fetch(`/api/fees?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setFees(data.fees || []);
        setSummary(data.summary);
      }
    } finally {
      setLoading(false);
    }
  }, [status, search]);

  useEffect(() => {
    Promise.all([fetch("/api/students?limit=100"), fetch("/api/academic-years")])
      .then(async ([sRes, yRes]) => {
        const sData = await sRes.json();
        const yData = await yRes.json();
        setStudents(sData.students || []);
        setYears(yData.academicYears || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(loadFees, 200);
    return () => clearTimeout(t);
  }, [loadFees]);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/fees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(assignForm),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to assign fee");
        return;
      }
      toast.success("Fee assigned to student");
      setAssignOpen(false);
      loadFees();
    } finally {
      setSaving(false);
    }
  };

  const openPayment = (fee: FeeRow) => {
    const remaining = Math.max(0, fee.totalAmount - fee.paidAmount);
    setPayFee(fee);
    setPayForm({
      amount: String(remaining),
      paymentMethod: "BANK_TRANSFER",
      transactionId: `TXN-${Date.now().toString().slice(-6)}`,
      notes: "",
    });
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payFee) return;
    setSaving(true);
    try {
      const res = await fetch("/api/fees/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          feeId: payFee.id,
          amount: Number(payForm.amount),
          paymentMethod: payForm.paymentMethod,
          transactionId: payForm.transactionId,
          notes: payForm.notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to record payment");
        return;
      }
      toast.success("Payment recorded successfully");
      setPayFee(null);
      loadFees();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Fee Management</h1>
          <p className="text-sm text-slate-500">
            Assign student fees, record manual payments, and track pending balances
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setAssignForm({
              studentId: students[0]?.id || "",
              academicYearId: years[0]?.id || "",
              title: "Tuition & Lab Fee",
              totalAmount: 2500,
              dueDate: new Date().toISOString().slice(0, 10),
            });
            setAssignOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Assign Fee
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Total Billed</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {formatCurrency(summary.totalAmount)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Collected Amount</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600">
              {formatCurrency(summary.paidAmount)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Outstanding Balance</p>
            <p className="mt-1 text-2xl font-bold text-amber-600">
              {formatCurrency(summary.pendingAmount)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-indigo-600" />
              Student Fee Ledger
            </CardTitle>
            <div className="flex gap-2">
              <div className="relative w-56">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search student..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-40"
              >
                <option value="">All Status</option>
                <option value="PAID">Paid</option>
                <option value="PARTIALLY_PAID">Partially Paid</option>
                <option value="PENDING">Pending</option>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Fee Title</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Paid</TableHead>
                <TableHead>Pending</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-slate-400">
                    Loading fee records...
                  </TableCell>
                </TableRow>
              ) : (
                fees.map((f) => {
                  const pending = Math.max(0, f.totalAmount - f.paidAmount);
                  return (
                    <TableRow key={f.id}>
                      <TableCell>
                        <p className="font-medium text-slate-900">{f.student.fullName}</p>
                        <p className="text-xs text-slate-400">
                          {f.student.studentId} · {f.student.class.code}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm text-slate-800">{f.title}</p>
                        <p className="text-xs text-slate-400">Due {formatDate(f.dueDate)}</p>
                      </TableCell>
                      <TableCell className="font-medium">{formatCurrency(f.totalAmount)}</TableCell>
                      <TableCell className="text-emerald-700 font-medium">
                        {formatCurrency(f.paidAmount)}
                      </TableCell>
                      <TableCell className="text-amber-700 font-medium">
                        {formatCurrency(pending)}
                      </TableCell>
                      <TableCell>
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
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Payment History"
                            onClick={() => setHistoryFee(f)}
                          >
                            <History className="h-4 w-4 text-slate-600" />
                          </Button>
                          {pending > 0 && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => openPayment(f)}
                            >
                              <Receipt className="h-3.5 w-3.5" />
                              Pay
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Assign Fee Modal */}
      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Fee to Student</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAssign} className="space-y-3">
            <div className="space-y-1">
              <Label>Student *</Label>
              <Select
                value={assignForm.studentId}
                onChange={(e) => setAssignForm({ ...assignForm, studentId: e.target.value })}
                required
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.studentId} — {s.fullName}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Fee Title *</Label>
              <Input
                value={assignForm.title}
                onChange={(e) => setAssignForm({ ...assignForm, title: e.target.value })}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Total Amount ($) *</Label>
                <Input
                  type="number"
                  min={1}
                  value={assignForm.totalAmount}
                  onChange={(e) =>
                    setAssignForm({ ...assignForm, totalAmount: Number(e.target.value) })
                  }
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Due Date *</Label>
                <Input
                  type="date"
                  value={assignForm.dueDate}
                  onChange={(e) => setAssignForm({ ...assignForm, dueDate: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Academic Year *</Label>
              <Select
                value={assignForm.academicYearId}
                onChange={(e) =>
                  setAssignForm({ ...assignForm, academicYearId: e.target.value })
                }
                required
              >
                {years.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setAssignOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Assigning..." : "Assign Fee"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Record Payment Modal */}
      <Dialog open={Boolean(payFee)} onOpenChange={(o) => !o && setPayFee(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Manual Payment</DialogTitle>
          </DialogHeader>
          {payFee && (
            <form onSubmit={handleRecordPayment} className="space-y-3">
              <p className="text-xs text-slate-500">
                {payFee.student.fullName} · Remaining Balance:{" "}
                <strong className="text-slate-900">
                  {formatCurrency(Math.max(0, payFee.totalAmount - payFee.paidAmount))}
                </strong>
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Amount ($) *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min={1}
                    value={payForm.amount}
                    onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label>Payment Method *</Label>
                  <Select
                    value={payForm.paymentMethod}
                    onChange={(e) =>
                      setPayForm({ ...payForm, paymentMethod: e.target.value })
                    }
                  >
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                    <option value="CARD">Card</option>
                    <option value="UPI">UPI</option>
                    <option value="CASH">Cash</option>
                    <option value="CHEQUE">Cheque</option>
                  </Select>
                </div>
              </div>
              <div className="space-y-1">
                <Label>Transaction / Reference ID *</Label>
                <Input
                  value={payForm.transactionId}
                  onChange={(e) => setPayForm({ ...payForm, transactionId: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Notes</Label>
                <Input
                  value={payForm.notes}
                  onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })}
                  placeholder="Installment note..."
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setPayFee(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Recording..." : "Confirm Payment"}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Payment History Modal */}
      <Dialog open={Boolean(historyFee)} onOpenChange={(o) => !o && setHistoryFee(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Payment History — {historyFee?.student.fullName}</DialogTitle>
          </DialogHeader>
          {historyFee && (
            <div className="space-y-2.5">
              {historyFee.payments.length === 0 ? (
                <p className="text-xs text-slate-500">No payments recorded yet.</p>
              ) : (
                historyFee.payments.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-lg border border-slate-100 p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{p.transactionId}</p>
                      <p className="text-slate-500">
                        {formatDate(p.paymentDate)} · {p.paymentMethod.replace("_", " ")}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-emerald-600">
                      +{formatCurrency(p.amount)}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
