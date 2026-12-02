"use client";

import { useEffect, useState } from "react";
import { BarChart3, Download } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { exportToCsv, formatCurrency } from "@/lib/utils";

interface ReportsPayload {
  enrollmentReport: { code: string; department: string; students: number; teachers: number; classes: number }[];
  attendanceReport: { code: string; name: string; total: number; present: number; absent: number; late: number; rate: number }[];
  examPerformanceReport: { code: string; subject: string; studentsEvaluated: number; avgPercentage: number; passRate: number }[];
  feeReport: { studentId: string; studentName: string; title: string; totalAmount: number; paidAmount: number; pendingAmount: number; status: string }[];
}

export default function ReportsPage() {
  const [data, setData] = useState<ReportsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/reports")
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="h-44 animate-pulse rounded-xl bg-slate-200/70" />;
  }

  if (!data) {
    return <p className="text-sm text-slate-500">Unable to load reports.</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Institutional Reports & Analytics
        </h1>
        <p className="text-sm text-slate-500">
          Generate and export CSV reports for enrollment, attendance, examinations, and fees
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Enrollment Report */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-indigo-600" />
                Enrollment Report
              </CardTitle>
              <CardDescription>Students & faculty by department</CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                exportToCsv(
                  "enrollment-report.csv",
                  ["Code", "Department", "Students", "Teachers", "Classes"],
                  data.enrollmentReport.map((r) => [
                    r.code,
                    r.department,
                    r.students,
                    r.teachers,
                    r.classes,
                  ])
                )
              }
            >
              <Download className="h-4 w-4" /> CSV
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Department</TableHead>
                  <TableHead>Students</TableHead>
                  <TableHead>Teachers</TableHead>
                  <TableHead>Classes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.enrollmentReport.map((r) => (
                  <TableRow key={r.code}>
                    <TableCell className="font-medium">{r.department}</TableCell>
                    <TableCell>{r.students}</TableCell>
                    <TableCell>{r.teachers}</TableCell>
                    <TableCell>{r.classes}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Attendance Report */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Class Attendance Report</CardTitle>
              <CardDescription>Attendance rate across classes</CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                exportToCsv(
                  "attendance-report.csv",
                  ["Class Code", "Class Name", "Total", "Present", "Late", "Absent", "Rate %"],
                  data.attendanceReport.map((r) => [
                    r.code,
                    r.name,
                    r.total,
                    r.present,
                    r.late,
                    r.absent,
                    `${r.rate}%`,
                  ])
                )
              }
            >
              <Download className="h-4 w-4" /> CSV
            </Button>
          </CardHeader>
          <CardContent className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.attendanceReport}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="code" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="rate" name="Attendance %" fill="#14b8a6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Exam Performance Report */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Examination Performance Report</CardTitle>
            <CardDescription>Average score and pass rate by subject</CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              exportToCsv(
                "exam-performance-report.csv",
                ["Code", "Subject", "Evaluated", "Avg %", "Pass Rate %"],
                data.examPerformanceReport.map((r) => [
                  r.code,
                  r.subject,
                  r.studentsEvaluated,
                  `${r.avgPercentage}%`,
                  `${r.passRate}%`,
                ])
              )
            }
          >
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Subject</TableHead>
                <TableHead>Students Evaluated</TableHead>
                <TableHead>Average Score</TableHead>
                <TableHead>Pass Rate</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.examPerformanceReport.map((p) => (
                <TableRow key={p.code}>
                  <TableCell className="font-medium">
                    {p.code} — {p.subject}
                  </TableCell>
                  <TableCell>{p.studentsEvaluated}</TableCell>
                  <TableCell>{p.avgPercentage}%</TableCell>
                  <TableCell>
                    <Badge variant="success">{p.passRate}%</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Fee Collection Report */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Fee Collection & Pending Balances Report</CardTitle>
            <CardDescription>Complete fee status across students</CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              exportToCsv(
                "fee-collection-report.csv",
                ["Student ID", "Student Name", "Fee Title", "Total", "Paid", "Pending", "Status"],
                data.feeReport.map((f) => [
                  f.studentId,
                  f.studentName,
                  f.title,
                  f.totalAmount,
                  f.paidAmount,
                  f.pendingAmount,
                  f.status,
                ])
              )
            }
          >
            <Download className="h-4 w-4" /> Export CSV
          </Button>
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
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.feeReport.slice(0, 15).map((f, i) => (
                <TableRow key={i}>
                  <TableCell>
                    {f.studentName} ({f.studentId})
                  </TableCell>
                  <TableCell>{f.title}</TableCell>
                  <TableCell>{formatCurrency(f.totalAmount)}</TableCell>
                  <TableCell className="text-emerald-700">{formatCurrency(f.paidAmount)}</TableCell>
                  <TableCell className="text-amber-700">{formatCurrency(f.pendingAmount)}</TableCell>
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
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
