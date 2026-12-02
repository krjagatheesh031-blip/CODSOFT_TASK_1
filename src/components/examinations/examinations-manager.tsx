"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, FileSpreadsheet, ClipboardEdit, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/utils";

interface ExamRow {
  id: string;
  name: string;
  examType: string;
  examDate: string;
  maxMarks: number;
  passingMarks: number;
  class: { id: string; code: string; name: string };
  academicYear: { name: string };
  subjects: { subject: { id: string; code: string; name: string } }[];
  _count: { results: number };
}

interface ExamDetail {
  id: string;
  name: string;
  maxMarks: number;
  class: {
    students: { id: string; studentId: string; fullName: string }[];
  };
  subjects: { subject: { id: string; code: string; name: string }; maxMarks: number }[];
  results: {
    studentId: string;
    subjectId: string;
    marksObtained: number;
    remarks: string | null;
  }[];
}

export function ExaminationsManager({ canDelete = false }: { canDelete?: boolean }) {
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [classes, setClasses] = useState<{ id: string; code: string; name: string }[]>([]);
  const [years, setYears] = useState<{ id: string; name: string }[]>([]);
  const [subjects, setSubjects] = useState<{ id: string; code: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    examType: "Midterm",
    classId: "",
    academicYearId: "",
    examDate: new Date().toISOString().slice(0, 10),
    maxMarks: 100,
    passingMarks: 40,
    subjectIds: [] as string[],
  });

  // Enter Marks modal
  const [marksOpen, setMarksOpen] = useState(false);
  const [activeExam, setActiveExam] = useState<ExamDetail | null>(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [scoreMap, setScoreMap] = useState<Record<string, string>>({});

  const loadData = async () => {
    setLoading(true);
    try {
      const [eRes, cRes, yRes, sRes] = await Promise.all([
        fetch("/api/examinations"),
        fetch("/api/classes"),
        fetch("/api/academic-years"),
        fetch("/api/subjects"),
      ]);
      const [eData, cData, yData, sData] = await Promise.all([
        eRes.json(),
        cRes.json(),
        yRes.json(),
        sRes.json(),
      ]);
      setExams(eData.examinations || []);
      setClasses(cData.classes || []);
      setYears(yData.academicYears || []);
      setSubjects(sData.subjects || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setForm({
      name: "",
      examType: "Midterm",
      classId: classes[0]?.id || "",
      academicYearId: years[0]?.id || "",
      examDate: new Date().toISOString().slice(0, 10),
      maxMarks: 100,
      passingMarks: 40,
      subjectIds: [],
    });
    setCreateOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.subjectIds.length === 0) {
      toast.error("Please select at least one subject");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/examinations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to create examination");
        return;
      }
      toast.success("Examination scheduled");
      setCreateOpen(false);
      loadData();
    } finally {
      setSaving(false);
    }
  };

  const openMarksEntry = async (examId: string) => {
    const res = await fetch(`/api/examinations/${examId}`);
    const data = await res.json();
    if (!res.ok) {
      toast.error("Failed to load exam details");
      return;
    }
    const detail: ExamDetail = data.examination;
    setActiveExam(detail);
    const firstSub = detail.subjects[0]?.subject.id || "";
    setSelectedSubjectId(firstSub);
    populateScores(detail, firstSub);
    setMarksOpen(true);
  };

  const populateScores = (detail: ExamDetail, subId: string) => {
    const next: Record<string, string> = {};
    for (const stu of detail.class.students) {
      const existing = detail.results.find(
        (r) => r.studentId === stu.id && r.subjectId === subId
      );
      next[stu.id] = existing ? String(existing.marksObtained) : "";
    }
    setScoreMap(next);
  };

  const handleSaveMarks = async () => {
    if (!activeExam || !selectedSubjectId) return;
    const entries = activeExam.class.students
      .filter((s) => scoreMap[s.id] !== undefined && scoreMap[s.id] !== "")
      .map((s) => ({
        studentId: s.id,
        marksObtained: Number(scoreMap[s.id]),
      }));

    if (entries.length === 0) {
      toast.error("Enter marks for at least one student");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/examinations/${activeExam.id}/results`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId: selectedSubjectId, entries }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save marks");
        return;
      }
      toast.success(`Saved marks for ${data.count} students`);
      setMarksOpen(false);
      loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExam = async (id: string) => {
    const res = await fetch(`/api/examinations/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Examination deleted");
      loadData();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Examinations</h1>
          <p className="text-sm text-slate-500">
            Schedule examinations, assign subjects, and enter student marks
          </p>
        </div>
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Schedule Exam
        </Button>
      </div>

      {loading ? (
        <div className="h-40 animate-pulse rounded-xl bg-slate-200/70" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {exams.map((exam) => (
            <Card key={exam.id} className="flex flex-col justify-between">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div>
                    <Badge variant="default" className="mb-1.5">
                      {exam.examType}
                    </Badge>
                    <CardTitle>{exam.name}</CardTitle>
                    <CardDescription>
                      {exam.class.code} · {formatDate(exam.examDate)}
                    </CardDescription>
                  </div>
                  {canDelete && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteExam(exam.id)}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Max / Passing Marks:</span>
                  <span className="font-semibold text-slate-900">
                    {exam.maxMarks} / {exam.passingMarks}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {exam.subjects.map((s) => (
                    <Badge key={s.subject.id} variant="outline">
                      {s.subject.code}
                    </Badge>
                  ))}
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  onClick={() => openMarksEntry(exam.id)}
                >
                  <ClipboardEdit className="h-4 w-4" />
                  Enter / Edit Marks ({exam._count.results} graded)
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Exam Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-indigo-600" />
              Schedule Examination
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="space-y-1">
              <Label>Examination Name *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Final Assessment — Fall 2026"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Exam Type</Label>
                <Select
                  value={form.examType}
                  onChange={(e) => setForm({ ...form, examType: e.target.value })}
                >
                  <option value="Midterm">Midterm</option>
                  <option value="Final">Final</option>
                  <option value="Quiz">Quiz</option>
                  <option value="Practical">Practical</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Exam Date *</Label>
                <Input
                  type="date"
                  value={form.examDate}
                  onChange={(e) => setForm({ ...form, examDate: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Class *</Label>
                <Select
                  value={form.classId}
                  onChange={(e) => setForm({ ...form, classId: e.target.value })}
                  required
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Academic Year *</Label>
                <Select
                  value={form.academicYearId}
                  onChange={(e) => setForm({ ...form, academicYearId: e.target.value })}
                  required
                >
                  {years.map((y) => (
                    <option key={y.id} value={y.id}>
                      {y.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Max Marks</Label>
                <Input
                  type="number"
                  value={form.maxMarks}
                  onChange={(e) => setForm({ ...form, maxMarks: Number(e.target.value) })}
                  min={1}
                />
              </div>
              <div className="space-y-1">
                <Label>Passing Marks</Label>
                <Input
                  type="number"
                  value={form.passingMarks}
                  onChange={(e) => setForm({ ...form, passingMarks: Number(e.target.value) })}
                  min={1}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Subjects *</Label>
              <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 p-2.5 max-h-36 overflow-y-auto">
                {subjects.map((sub) => (
                  <label key={sub.id} className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.subjectIds.includes(sub.id)}
                      onChange={() =>
                        setForm((prev) => ({
                          ...prev,
                          subjectIds: prev.subjectIds.includes(sub.id)
                            ? prev.subjectIds.filter((id) => id !== sub.id)
                            : [...prev.subjectIds, sub.id],
                        }))
                      }
                    />
                    <span>
                      {sub.code} — {sub.name}
                    </span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Scheduling..." : "Schedule Exam"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Enter Marks Modal */}
      <Dialog open={marksOpen} onOpenChange={setMarksOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Enter Marks — {activeExam?.name}</DialogTitle>
          </DialogHeader>
          {activeExam && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Label className="shrink-0">Subject:</Label>
                <Select
                  value={selectedSubjectId}
                  onChange={(e) => {
                    setSelectedSubjectId(e.target.value);
                    populateScores(activeExam, e.target.value);
                  }}
                >
                  {activeExam.subjects.map((s) => (
                    <option key={s.subject.id} value={s.subject.id}>
                      {s.subject.code} — {s.subject.name} (Max {s.maxMarks})
                    </option>
                  ))}
                </Select>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead className="w-36">Marks Obtained</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activeExam.class.students.map((stu) => (
                    <TableRow key={stu.id}>
                      <TableCell className="font-mono text-xs">{stu.studentId}</TableCell>
                      <TableCell className="font-medium">{stu.fullName}</TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min={0}
                          max={activeExam.maxMarks}
                          step="0.5"
                          value={scoreMap[stu.id] ?? ""}
                          onChange={(e) =>
                            setScoreMap((prev) => ({ ...prev, [stu.id]: e.target.value }))
                          }
                          placeholder={`0 - ${activeExam.maxMarks}`}
                          className="h-8"
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setMarksOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSaveMarks} disabled={saving}>
                  {saving ? "Saving..." : "Save Marks"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
