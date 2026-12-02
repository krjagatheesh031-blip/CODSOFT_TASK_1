"use client";

import { useEffect, useState } from "react";
import { FolderKanban, Award, CalendarCheck, CreditCard } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function StudentAcademicHistoryPage() {
  const [student, setStudent] = useState<{
    id: string;
    studentId: string;
    fullName: string;
    admissionDate: string;
    class: { code: string; name: string };
    department: { name: string };
  } | null>(null);
  const [results, setResults] = useState<
    {
      key: string;
      examination: { name: string; examDate: string };
      totalObtained: number;
      totalMax: number;
      percentage: number;
      overallGrade: string;
      isPassed: boolean;
    }[]
  >([]);
  const [attSummary, setAttSummary] = useState({ totalDays: 0, presentDays: 0, percentage: 0 });
  const [feeSummary, setFeeSummary] = useState({ totalAmount: 0, paidAmount: 0, pendingAmount: 0 });

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me").then((r) => r.json()),
      fetch("/api/results").then((r) => r.json()),
      fetch("/api/attendance").then((r) => r.json()),
      fetch("/api/fees").then((r) => r.json()),
    ]).then(([me, res, att, fee]) => {
      setStudent(me.user?.student || null);
      setResults(res.results || []);
      if (att.summary) setAttSummary(att.summary);
      if (fee.summary) setFeeSummary(fee.summary);
    });
  }, []);

  if (!student) {
    return <div className="h-40 animate-pulse rounded-xl bg-slate-200/70" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Academic History</h1>
        <p className="text-sm text-slate-500">
          Consolidated academic record for {student.fullName} ({student.studentId})
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FolderKanban className="h-4 w-4 text-indigo-600" />
            Enrollment Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-400">Current Class</p>
            <p className="font-medium">
              {student.class.code} — {student.class.name}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Department</p>
            <p className="font-medium">{student.department.name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Admission Date</p>
            <p className="font-medium">{formatDate(student.admissionDate)}</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarCheck className="h-4 w-4 text-teal-600" />
              Attendance Standing
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="text-3xl font-bold text-slate-900">{attSummary.percentage}%</p>
            <p className="text-xs text-slate-500">
              {attSummary.presentDays} present out of {attSummary.totalDays} days
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CreditCard className="h-4 w-4 text-amber-600" />
              Fee Standing
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p>
              Total Billed: <strong>{formatCurrency(feeSummary.totalAmount)}</strong>
            </p>
            <p>
              Paid: <strong className="text-emerald-600">{formatCurrency(feeSummary.paidAmount)}</strong>
            </p>
            <p>
              Pending:{" "}
              <strong className="text-amber-600">{formatCurrency(feeSummary.pendingAmount)}</strong>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Award className="h-4 w-4 text-indigo-600" />
              Examinations Taken
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {results.length === 0 ? (
              <p className="text-slate-400">No examinations graded yet.</p>
            ) : (
              results.map((r) => (
                <div key={r.key} className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                  <div>
                    <p className="font-medium text-slate-800">{r.examination.name}</p>
                    <p className="text-slate-400">{r.percentage}%</p>
                  </div>
                  <Badge variant={r.isPassed ? "success" : "destructive"}>
                    {r.overallGrade}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
