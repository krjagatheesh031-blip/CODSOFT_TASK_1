"use client";

import { useEffect, useState } from "react";
import { FolderKanban, CalendarCheck, Award, CreditCard } from "lucide-react";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";

interface StudentOption {
  id: string;
  studentId: string;
  fullName: string;
}

interface StudentFullRecord {
  studentId: string;
  fullName: string;
  email: string;
  phone: string;
  admissionDate: string;
  status: string;
  class: { code: string; name: string; academicYear: { name: string } };
  department: { name: string };
  attendances: { id: string; date: string; status: string }[];
  examResults: {
    id: string;
    marksObtained: number;
    maxMarks: number;
    grade: string;
    isPassed: boolean;
    examination: { name: string };
    subject: { code: string; name: string };
  }[];
  fees: {
    id: string;
    title: string;
    totalAmount: number;
    paidAmount: number;
    status: string;
    payments: { id: string; amount: number; paymentDate: string; transactionId: string }[];
  }[];
}

export default function AcademicRecordsPage() {
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [record, setRecord] = useState<StudentFullRecord | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/students?limit=100")
      .then((r) => r.json())
      .then((d) => {
        const list = d.students || [];
        setStudents(list);
        if (list.length > 0) setSelectedId(list[0].id);
      });
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    setLoading(true);
    fetch(`/api/students/${selectedId}`)
      .then((r) => r.json())
      .then((d) => setRecord(d.student || null))
      .finally(() => setLoading(false));
  }, [selectedId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Academic Records</h1>
          <p className="text-sm text-slate-500">
            Centralized student dossier combining enrollment, attendance, exam results, and fees
          </p>
        </div>
        <Select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="w-full sm:w-72"
        >
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.studentId} — {s.fullName}
            </option>
          ))}
        </Select>
      </div>

      {loading || !record ? (
        <div className="h-44 animate-pulse rounded-xl bg-slate-200/70" />
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FolderKanban className="h-4 w-4 text-indigo-600" />
                {record.fullName} ({record.studentId})
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm sm:grid-cols-4">
              <div>
                <p className="text-xs text-slate-400">Class</p>
                <p className="font-medium">
                  {record.class.code} — {record.class.name}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Department</p>
                <p className="font-medium">{record.department.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Academic Year</p>
                <p className="font-medium">{record.class.academicYear.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Admission Date</p>
                <p className="font-medium">{formatDate(record.admissionDate)}</p>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <CalendarCheck className="h-4 w-4 text-teal-600" />
                  Attendance History
                </CardTitle>
              </CardHeader>
              <CardContent className="max-h-72 space-y-2 overflow-y-auto text-xs">
                {record.attendances.map((a) => (
                  <div key={a.id} className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                    <span>{formatDate(a.date)}</span>
                    <Badge
                      variant={
                        a.status === "PRESENT"
                          ? "success"
                          : a.status === "LATE"
                          ? "warning"
                          : "destructive"
                      }
                    >
                      {a.status}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Award className="h-4 w-4 text-indigo-600" />
                  Examination Results
                </CardTitle>
              </CardHeader>
              <CardContent className="max-h-72 space-y-2 overflow-y-auto text-xs">
                {record.examResults.length === 0 ? (
                  <p className="text-slate-400">No results recorded.</p>
                ) : (
                  record.examResults.map((r) => (
                    <div key={r.id} className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                      <div>
                        <p className="font-medium text-slate-800">{r.subject.code}</p>
                        <p className="text-slate-400">{r.examination.name}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold">
                          {r.marksObtained}/{r.maxMarks}
                        </span>
                        <Badge variant={r.isPassed ? "success" : "destructive"}>{r.grade}</Badge>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <CreditCard className="h-4 w-4 text-amber-600" />
                  Fee Payment History
                </CardTitle>
              </CardHeader>
              <CardContent className="max-h-72 space-y-3 overflow-y-auto text-xs">
                {record.fees.map((f) => (
                  <div key={f.id} className="rounded-lg border border-slate-100 p-2.5 space-y-1.5">
                    <div className="flex justify-between font-medium">
                      <span>{f.title}</span>
                      <Badge variant={f.status === "PAID" ? "success" : "warning"}>
                        {f.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="text-slate-500">
                      Paid {formatCurrency(f.paidAmount)} of {formatCurrency(f.totalAmount)}
                    </p>
                    {f.payments.map((p) => (
                      <div key={p.id} className="flex justify-between text-[11px] text-slate-500">
                        <span>{p.transactionId}</span>
                        <span className="text-emerald-600 font-medium">
                          +{formatCurrency(p.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
