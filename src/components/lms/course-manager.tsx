"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Library, FolderPlus, FileUp, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface CourseItem {
  id: string;
  code: string;
  title: string;
  description: string;
  category: string;
  level: string;
  durationHours: number;
  isApproved: boolean;
  instructor: { id: string; fullName: string };
  _count: { modules: number; enrollments: number; resources: number; quizzes: number };
}

export function CourseManager({ isAdmin = false }: { isAdmin?: boolean }) {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [teachers, setTeachers] = useState<{ id: string; fullName: string }[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    code: "",
    title: "",
    description: "",
    category: "Web Development",
    level: "INTERMEDIATE",
    durationHours: 12,
    instructorId: "",
  });

  // Content modal (Add Module / Lesson / Resource)
  const [contentCourse, setContentCourse] = useState<{
    id: string;
    title: string;
    modules: { id: string; title: string }[];
  } | null>(null);
  const [modTitle, setModTitle] = useState("");
  const [lesForm, setLesForm] = useState({ moduleId: "", title: "", content: "", videoUrl: "" });
  const [resForm, setResForm] = useState({ title: "", resourceType: "PDF", fileUrl: "" });

  const load = async () => {
    const res = await fetch("/api/courses");
    if (res.ok) {
      const d = await res.json();
      setCourses(d.courses || []);
    }
    if (isAdmin) {
      const tRes = await fetch("/api/teachers");
      if (tRes.ok) {
        const t = await tRes.json();
        setTeachers(t.teachers || []);
      }
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const d = await res.json();
    if (res.ok) {
      toast.success("Course created");
      setCreateOpen(false);
      load();
    } else {
      toast.error(d.error || "Failed to create course");
    }
  };

  const openManageContent = async (id: string) => {
    const res = await fetch(`/api/courses/${id}`);
    if (res.ok) {
      const d = await res.json();
      setContentCourse(d.course);
      setLesForm({
        moduleId: d.course.modules?.[0]?.id || "",
        title: "",
        content: "",
        videoUrl: "",
      });
    }
  };

  const addModule = async () => {
    if (!contentCourse || !modTitle.trim()) return;
    const res = await fetch(`/api/courses/${contentCourse.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ADD_MODULE", title: modTitle }),
    });
    if (res.ok) {
      toast.success("Module added");
      setModTitle("");
      openManageContent(contentCourse.id);
      load();
    }
  };

  const addLesson = async () => {
    if (!contentCourse || !lesForm.moduleId || !lesForm.title.trim()) return;
    const res = await fetch(`/api/courses/${contentCourse.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ADD_LESSON", ...lesForm }),
    });
    if (res.ok) {
      toast.success("Lesson added");
      setLesForm((p) => ({ ...p, title: "", content: "", videoUrl: "" }));
      openManageContent(contentCourse.id);
    }
  };

  const uploadResourceFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/uploads", { method: "POST", body: fd });
    const d = await res.json();
    if (res.ok) {
      setResForm((p) => ({ ...p, fileUrl: d.url }));
      toast.success("File uploaded");
    }
  };

  const addResource = async () => {
    if (!contentCourse || !resForm.title.trim() || !resForm.fileUrl.trim()) return;
    const res = await fetch(`/api/courses/${contentCourse.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ADD_RESOURCE", ...resForm }),
    });
    if (res.ok) {
      toast.success("Study material added");
      setResForm({ title: "", resourceType: "PDF", fileUrl: "" });
      load();
    }
  };

  const toggleApprove = async (c: CourseItem) => {
    const res = await fetch(`/api/courses/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isApproved: !c.isApproved }),
    });
    if (res.ok) {
      toast.success(c.isApproved ? "Course unapproved" : "Course approved");
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Learning Management (Courses)
          </h1>
          <p className="text-sm text-slate-500">
            Create courses, add modules/lessons/study materials, and monitor enrollments
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setForm({
              code: "",
              title: "",
              description: "",
              category: "Web Development",
              level: "INTERMEDIATE",
              durationHours: 12,
              instructorId: teachers[0]?.id || "",
            });
            setCreateOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Create Course
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map((c) => (
          <Card key={c.id} className="flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-center justify-between">
                <Badge variant="default">{c.code}</Badge>
                <Badge variant={c.isApproved ? "success" : "warning"}>
                  {c.isApproved ? "Approved" : "Pending Approval"}
                </Badge>
              </div>
              <CardTitle className="mt-2">{c.title}</CardTitle>
              <CardDescription>
                {c.instructor.fullName} · {c.category} · {c.level}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2 text-center">
                <div>
                  <p className="font-bold text-slate-900">{c._count.modules}</p>
                  <p className="text-slate-400">Modules</p>
                </div>
                <div>
                  <p className="font-bold text-slate-900">{c._count.enrollments}</p>
                  <p className="text-slate-400">Students</p>
                </div>
                <div>
                  <p className="font-bold text-slate-900">{c._count.resources}</p>
                  <p className="text-slate-400">Materials</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  className="flex-1"
                  onClick={() => openManageContent(c.id)}
                >
                  <FolderPlus className="h-3.5 w-3.5" /> Manage Content
                </Button>
                {isAdmin && (
                  <Button size="sm" variant="outline" onClick={() => toggleApprove(c)}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Library className="h-4 w-4 text-indigo-600" /> Create LMS Course
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Course Code *</Label>
                <Input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="LMS-CS-301"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Category *</Label>
                <Input
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Course Title *</Label>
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
                <Label>Level</Label>
                <Select
                  value={form.level}
                  onChange={(e) => setForm({ ...form, level: e.target.value })}
                >
                  <option value="BEGINNER">Beginner</option>
                  <option value="INTERMEDIATE">Intermediate</option>
                  <option value="ADVANCED">Advanced</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Duration (Hours)</Label>
                <Input
                  type="number"
                  value={form.durationHours}
                  onChange={(e) => setForm({ ...form, durationHours: Number(e.target.value) })}
                />
              </div>
            </div>
            {isAdmin && (
              <div className="space-y-1">
                <Label>Instructor *</Label>
                <Select
                  value={form.instructorId}
                  onChange={(e) => setForm({ ...form, instructorId: e.target.value })}
                  required
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName}
                    </option>
                  ))}
                </Select>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Create Course</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Content Manager Modal */}
      <Dialog open={Boolean(contentCourse)} onOpenChange={(o) => !o && setContentCourse(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Manage Content — {contentCourse?.title}</DialogTitle>
          </DialogHeader>
          {contentCourse && (
            <div className="space-y-5 text-xs">
              <div className="space-y-2 rounded-lg border p-3">
                <p className="font-semibold text-slate-800">1. Add Module</p>
                <div className="flex gap-2">
                  <Input
                    placeholder="Module title..."
                    value={modTitle}
                    onChange={(e) => setModTitle(e.target.value)}
                  />
                  <Button size="sm" onClick={addModule}>
                    Add
                  </Button>
                </div>
              </div>

              <div className="space-y-2 rounded-lg border p-3">
                <p className="font-semibold text-slate-800">2. Add Lesson</p>
                <Select
                  value={lesForm.moduleId}
                  onChange={(e) => setLesForm({ ...lesForm, moduleId: e.target.value })}
                >
                  <option value="">Select Module</option>
                  {contentCourse.modules.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </Select>
                <Input
                  placeholder="Lesson title..."
                  value={lesForm.title}
                  onChange={(e) => setLesForm({ ...lesForm, title: e.target.value })}
                />
                <Input
                  placeholder="Video URL (optional, e.g. YouTube embed)"
                  value={lesForm.videoUrl}
                  onChange={(e) => setLesForm({ ...lesForm, videoUrl: e.target.value })}
                />
                <Button size="sm" onClick={addLesson}>
                  Add Lesson
                </Button>
              </div>

              <div className="space-y-2 rounded-lg border p-3">
                <p className="font-semibold text-slate-800">3. Upload Study Material (PDF / Link)</p>
                <Input
                  placeholder="Resource title..."
                  value={resForm.title}
                  onChange={(e) => setResForm({ ...resForm, title: e.target.value })}
                />
                <div className="flex items-center gap-2">
                  <Input type="file" onChange={uploadResourceFile} />
                  <FileUp className="h-4 w-4 text-slate-400" />
                </div>
                <Input
                  placeholder="Or paste resource URL..."
                  value={resForm.fileUrl}
                  onChange={(e) => setResForm({ ...resForm, fileUrl: e.target.value })}
                />
                <Button size="sm" onClick={addResource}>
                  Add Material
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
