"use client";

import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { CalendarCheck, Save, History } from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/utils";

interface ClassOption {
  id: string;
  code: string;
  name: string;
}

interface StudentItem {
  id: string;
  studentId: string;
  fullName: string;
}

interface AttendanceRecord {
  id: string;
  date: string;
  status: "PRESENT" | "ABSENT" | "LATE";
  remarks: string | null;
  student: { id: string; studentId: string; fullName: string };
  class: { id: string; code: string; name: string };
}

type AttStatus = "PRESENT" | "ABSENT" | "LATE";

const CHART_COLORS = ["#10b981", "#f59e0b", "#ef4444"];

export function AttendanceManager() {
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [marks, setMarks] = useState<Record<string, { status: AttStatus; remarks: string }>>({});
  const [saving, setSaving] = useState(false);

  // History & summary
  const [history, setHistory] = useState<AttendanceRecord[]>([]);
  const [summary, setSummary] = useState({
    totalDays: 0,
    presentDays: 0,
    lateDays: 0,
    absentDays: 0,
    percentage: 0,
  });
  const [filterStatus, setFilterStatus] = useState("");

  useEffect(() => {
    fetch("/api/classes")
      .then((r) => r.json())
      .then((d) => {
        const list = d.classes || [];
        setClasses(list);
        if (list.length > 0) setSelectedClassId(list[0].id);
      })
      .catch(() => toast.error("Failed to load classes"));
  }, []);

  const loadRosterAndExisting = useCallback(async () => {
    if (!selectedClassId) return;
    try {
      const [stuRes, attRes] = await Promise.all([
        fetch(`/api/students?classId=${selectedClassId}&status=ACTIVE&limit=100`),
        fetch(`/api/attendance?classId=${selectedClassId}&date=${selectedDate}`),
      ]);
      const stuData = await stuRes.json();
      const attData = await attRes.json();

      const stuList: StudentItem[] = stuData.students || [];
      setStudents(stuList);

      const existingMap = new Map<string, AttendanceRecord>();
      for (const r of (attData.records || []) as AttendanceRecord[]) {
        existingMap.set(r.student.id, r);
      }

      const nextMarks: Record<string, { status: AttStatus; remarks: string }> = {};
      for (const s of stuList) {
        const ex = existingMap.get(s.id);
        nextMarks[s.id] = {
          status: ex ? ex.status : "PRESENT",
          remarks: ex?.remarks || "",
        };
      }
      setMarks(nextMarks);
    } catch {
      toast.error("Failed to load class roster");
    }
  }, [selectedClassId, selectedDate]);

  const loadHistory = useCallback(async () => {
    const params = new URLSearchParams();
    if (selectedClassId) params.set("classId", selectedClassId);
    if (filterStatus) params.set("status", filterStatus);

    const res = await fetch(`/api/attendance?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setHistory(data.records || []);
      setSummary(data.summary);
    }
  }, [selectedClassId, filterStatus]);

  useEffect(() => {
    loadRosterAndExisting();
    loadHistory();
  }, [loadRosterAndExisting, loadHistory]);

  const handleSave = async () => {
    if (!selectedClassId || students.length === 0) return;
    setSaving(true);
    try {
      const records = students.map((s) => ({
        studentId: s.id,
        status: marks[s.id]?.status || "PRESENT",
        remarks: marks[s.id]?.remarks || null,
      }));
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ classId: selectedClassId, date: selectedDate, records }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save attendance");
        return;
      }
      toast.success(`Saved attendance for ${data.count} students`);
      loadHistory();
    } catch {
      toast.error("Error saving attendance");
    } finally {
      setSaving(false);
    }
  };

  const chartData = [
    { name: "Present", value: summary.presentDays },
    { name: "Late", value: summary.lateDays },
    { name: "Absent", value: summary.absentDays },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Attendance Management</h1>
        <p className="text-sm text-slate-500">
          Mark daily attendance, update existing records, and monitor attendance rates
        </p>
      </div>

      {/* Summary + Chart */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="grid grid-cols-2 gap-4 lg:col-span-2 sm:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">Total Records</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{summary.totalDays}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">Present Days</p>
              <p className="mt-1 text-2xl font-bold text-emerald-600">{summary.presentDays}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">Absent Days</p>
              <p className="mt-1 text-2xl font-bold text-red-600">{summary.absentDays}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">Attendance Rate</p>
              <p className="mt-1 text-2xl font-bold text-indigo-600">{summary.percentage}%</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardContent className="h-36 p-2">
            {chartData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                No attendance data yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={chartData} dataKey="value" cx="50%" cy="50%" innerRadius={28} outerRadius={48}>
                    {chartData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Mark Attendance Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CalendarCheck className="h-4 w-4 text-indigo-600" />
                Mark / Edit Attendance
              </CardTitle>
              <CardDescription>
                Select class and date. Existing records for that date are loaded automatically.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <div className="space-y-1">
                <Label>Class</Label>
                <Select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="w-52"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Date</Label>
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-40"
                />
              </div>
              <Button onClick={handleSave} disabled={saving || students.length === 0}>
                <Save className="h-4 w-4" />
                {saving ? "Saving..." : "Save Attendance"}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student ID</TableHead>
                <TableHead>Student Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Remarks</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="py-8 text-center text-slate-400">
                    No active students in this class.
                  </TableCell>
                </TableRow>
              ) : (
                students.map((s) => {
                  const current = marks[s.id] || { status: "PRESENT", remarks: "" };
                  return (
                    <TableRow key={s.id}>
                      <TableCell className="font-mono text-xs text-indigo-700">
                        {s.studentId}
                      </TableCell>
                      <TableCell className="font-medium text-slate-900">{s.fullName}</TableCell>
                      <TableCell>
                        <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                          {(["PRESENT", "LATE", "ABSENT"] as AttStatus[]).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() =>
                                setMarks((prev) => ({
                                  ...prev,
                                  [s.id]: { ...current, status: st },
                                }))
                              }
                              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                                current.status === st
                                  ? st === "PRESENT"
                                    ? "bg-emerald-600 text-white"
                                    : st === "LATE"
                                    ? "bg-amber-500 text-white"
                                    : "bg-red-600 text-white"
                                  : "text-slate-600 hover:bg-white"
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Input
                          placeholder="Optional note..."
                          value={current.remarks}
                          onChange={(e) =>
                            setMarks((prev) => ({
                              ...prev,
                              [s.id]: { ...current, remarks: e.target.value },
                            }))
                          }
                          className="h-8 text-xs"
                        />
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Attendance History */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <History className="h-4 w-4 text-teal-600" />
              Attendance History
            </CardTitle>
          </div>
          <Select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-36"
          >
            <option value="">All Status</option>
            <option value="PRESENT">Present</option>
            <option value="LATE">Late</option>
            <option value="ABSENT">Absent</option>
          </Select>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Student</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Remarks</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {history.slice(0, 25).map((rec) => (
                <TableRow key={rec.id}>
                  <TableCell className="text-xs">{formatDate(rec.date)}</TableCell>
                  <TableCell>
                    <span className="font-medium">{rec.student.fullName}</span>{" "}
                    <span className="text-xs text-slate-400">({rec.student.studentId})</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{rec.class.code}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        rec.status === "PRESENT"
                          ? "success"
                          : rec.status === "LATE"
                          ? "warning"
                          : "destructive"
                      }
                    >
                      {rec.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-slate-500">{rec.remarks || "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
