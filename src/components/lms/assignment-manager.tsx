"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, ClipboardList, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDate } from "@/lib/utils";

interface SubmissionItem {
  id: string;
  content: string | null;
  fileUrl: string | null;
  status: string;
  marksObtained: number | null;
  feedback: string | null;
  student: { studentId: string; fullName: string };
}

interface AssignmentItem {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  maxMarks: number;
  class: { code: string } | null;
  course: { code: string } | null;
  submissions: SubmissionItem[];
}

export function AssignmentManager() {
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [classes, setClasses] = useState<{ id: string; code: string; name: string }[]>([]);
  const [courses, setCourses] = useState<{ id: string; code: string; title: string }[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    classId: "",
    courseId: "",
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    maxMarks: 100,
  });

  const [gradingSub, setGradingSub] = useState<{ sub: SubmissionItem; maxMarks: number } | null>(null);
  const [marks, setMarks] = useState("");
  const [feedback, setFeedback] = useState("");

  const load = async () => {
    const [aRes, cRes, crRes] = await Promise.all([
      fetch("/api/assignments"),
      fetch("/api/classes"),
      fetch("/api/courses"),
    ]);
    if (aRes.ok) setAssignments((await aRes.json()).assignments || []);
    if (cRes.ok) setClasses((await cRes.json()).classes || []);
    if (crRes.ok) setCourses((await crRes.json()).courses || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/assignments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      toast.success("Assignment created");
      setCreateOpen(false);
      load();
    } else {
      const d = await res.json();
      toast.error(d.error || "Failed to create assignment");
    }
  };

  const handleGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingSub) return;
    const res = await fetch(`/api/assignments/${gradingSub.sub.id}/grade`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ marksObtained: Number(marks), feedback }),
    });
    if (res.ok) {
      toast.success("Submission graded");
      setGradingSub(null);
      load();
    } else {
      toast.error("Failed to grade");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Assignment Management
          </h1>
          <p className="text-sm text-slate-500">
            Create coursework assignments, review student submissions, and grade work
          </p>
        </div>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" /> Create Assignment
        </Button>
      </div>

      <div className="space-y-4">
        {assignments.map((a) => (
          <Card key={a.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <ClipboardList className="h-4 w-4 text-indigo-600" />
                    {a.title}
                  </CardTitle>
                  <CardDescription>
                    {a.class?.code || a.course?.code || "General"} · Due {formatDate(a.dueDate)} · Max{" "}
                    {a.maxMarks} marks
                  </CardDescription>
                </div>
                <Badge variant="outline">{a.submissions.length} Submissions</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <p className="text-slate-600">{a.description}</p>
              {a.submissions.length > 0 && (
                <div className="space-y-2 border-t pt-2">
                  {a.submissions.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-2.5"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {sub.student.fullName} ({sub.student.studentId})
                        </p>
                        {sub.content && <p className="text-slate-600">{sub.content}</p>}
                        {sub.fileUrl && (
                          <a
                            href={sub.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-indigo-600 hover:underline"
                          >
                            Download Attachment
                          </a>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={sub.status === "GRADED" ? "success" : "warning"}>
                          {sub.status === "GRADED"
                            ? `${sub.marksObtained}/${a.maxMarks}`
                            : sub.status}
                        </Badge>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setGradingSub({ sub, maxMarks: a.maxMarks });
                            setMarks(sub.marksObtained ? String(sub.marksObtained) : "");
                            setFeedback(sub.feedback || "");
                          }}
                        >
                          <CheckCircle className="h-3.5 w-3.5" /> Grade
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Assignment</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="space-y-1">
              <Label>Title *</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Description *</Label>
              <Input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Class</Label>
                <Select
                  value={form.classId}
                  onChange={(e) => setForm({ ...form, classId: e.target.value })}
                >
                  <option value="">Optional</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <Label>LMS Course</Label>
                <Select
                  value={form.courseId}
                  onChange={(e) => setForm({ ...form, courseId: e.target.value })}
                >
                  <option value="">Optional</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.title}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Due Date *</Label>
                <Input
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Max Marks</Label>
                <Input
                  type="number"
                  value={form.maxMarks}
                  onChange={(e) => setForm({ ...form, maxMarks: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Create</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(gradingSub)} onOpenChange={(o) => !o && setGradingSub(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Grade — {gradingSub?.sub.student.fullName}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleGrade} className="space-y-3">
            <div className="space-y-1">
              <Label>Marks (Max {gradingSub?.maxMarks}) *</Label>
              <Input
                type="number"
                min={0}
                max={gradingSub?.maxMarks}
                value={marks}
                onChange={(e) => setMarks(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Feedback</Label>
              <Input
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Constructive feedback..."
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setGradingSub(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Grade</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
