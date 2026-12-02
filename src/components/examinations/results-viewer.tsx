"use client";

import { useEffect, useState } from "react";
import { Award, Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { exportToCsv, formatDate } from "@/lib/utils";

interface ResultSummary {
  key: string;
  examination: { id: string; name: string; examType: string; examDate: string };
  student: {
    id: string;
    studentId: string;
    fullName: string;
    class: { id: string; code: string; name: string };
  };
  subjects: {
    subjectId: string;
    subjectCode: string;
    subjectName: string;
    marksObtained: number;
    maxMarks: number;
    grade: string;
    isPassed: boolean;
  }[];
  totalObtained: number;
  totalMax: number;
  percentage: number;
  overallGrade: string;
  isPassed: boolean;
}

export function ResultsViewer({ readOnlyStudent = false }: { readOnlyStudent?: boolean }) {
  const [results, setResults] = useState<ResultSummary[]>([]);
  const [exams, setExams] = useState<{ id: string; name: string }[]>([]);
  const [examId, setExamId] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/examinations")
      .then((r) => r.json())
      .then((d) => setExams(d.examinations || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (examId) params.set("examinationId", examId);
    fetch(`/api/results?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setResults(d.results || []))
      .finally(() => setLoading(false));
  }, [examId]);

  const handleExport = () => {
    exportToCsv(
      "edumanage-exam-results.csv",
      ["Student ID", "Student Name", "Class", "Examination", "Total Marks", "Max Marks", "Percentage", "Grade", "Status"],
      results.map((r) => [
        r.student.studentId,
        r.student.fullName,
        r.student.class.code,
        r.examination.name,
        r.totalObtained,
        r.totalMax,
        `${r.percentage}%`,
        r.overallGrade,
        r.isPassed ? "PASS" : "FAIL",
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {readOnlyStudent ? "My Examination Results" : "Examination Results"}
          </h1>
          <p className="text-sm text-slate-500">
            Student-wise marks, calculated percentages, grades, and pass/fail status
          </p>
        </div>
        <div className="flex gap-2">
          <Select
            value={examId}
            onChange={(e) => setExamId(e.target.value)}
            className="w-56"
          >
            <option value="">All Examinations</option>
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </Select>
          {!readOnlyStudent && results.length > 0 && (
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="h-4 w-4 text-indigo-600" />
            Performance Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Examination</TableHead>
                <TableHead>Subject Breakdown</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Percentage</TableHead>
                <TableHead>Grade</TableHead>
                <TableHead>Result</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-slate-400">
                    Loading results...
                  </TableCell>
                </TableRow>
              ) : results.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-slate-400">
                    No examination results available.
                  </TableCell>
                </TableRow>
              ) : (
                results.map((r) => (
                  <TableRow key={r.key}>
                    <TableCell>
                      <p className="font-medium text-slate-900">{r.student.fullName}</p>
                      <p className="text-xs text-slate-400">
                        {r.student.studentId} · {r.student.class.code}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium text-slate-800">{r.examination.name}</p>
                      <p className="text-xs text-slate-400">{formatDate(r.examination.examDate)}</p>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {r.subjects.map((sub) => (
                          <Badge key={sub.subjectId} variant="outline">
                            {sub.subjectCode}: {sub.marksObtained}/{sub.maxMarks} ({sub.grade})
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="font-semibold">
                      {r.totalObtained} / {r.totalMax}
                    </TableCell>
                    <TableCell className="font-semibold text-indigo-700">
                      {r.percentage}%
                    </TableCell>
                    <TableCell>
                      <Badge variant="default">{r.overallGrade}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={r.isPassed ? "success" : "destructive"}>
                        {r.isPassed ? "PASS" : "FAIL"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
