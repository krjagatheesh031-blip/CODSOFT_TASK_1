"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, BookOpen, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

interface ClassRow {
  id: string;
  code: string;
  name: string;
  section: string;
  capacity: number;
  academicYearId: string;
  departmentId: string;
  classTeacherId: string | null;
  academicYear: { id: string; name: string };
  department: { id: string; code: string; name: string };
  classTeacher: { id: string; fullName: string } | null;
  subjects: { subject: { id: string; code: string; name: string } }[];
  _count: { students: number };
}

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [departments, setDepartments] = useState<{ id: string; code: string; name: string }[]>([]);
  const [teachers, setTeachers] = useState<{ id: string; fullName: string }[]>([]);
  const [years, setYears] = useState<{ id: string; name: string }[]>([]);
  const [subjects, setSubjects] = useState<{ id: string; code: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ClassRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClassRow | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    code: "",
    name: "",
    section: "A",
    academicYearId: "",
    departmentId: "",
    classTeacherId: "",
    capacity: 40,
    subjectIds: [] as string[],
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [cRes, dRes, tRes, yRes, sRes] = await Promise.all([
        fetch("/api/classes"),
        fetch("/api/departments"),
        fetch("/api/teachers"),
        fetch("/api/academic-years"),
        fetch("/api/subjects"),
      ]);
      const [cData, dData, tData, yData, sData] = await Promise.all([
        cRes.json(),
        dRes.json(),
        tRes.json(),
        yRes.json(),
        sRes.json(),
      ]);
      setClasses(cData.classes || []);
      setDepartments(dData.departments || []);
      setTeachers(tData.teachers || []);
      setYears(yData.academicYears || []);
      setSubjects(sData.subjects || []);
    } catch {
      toast.error("Failed to load class data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({
      code: "",
      name: "",
      section: "A",
      academicYearId: years[0]?.id || "",
      departmentId: departments[0]?.id || "",
      classTeacherId: "",
      capacity: 40,
      subjectIds: [],
    });
    setFormOpen(true);
  };

  const openEdit = (cls: ClassRow) => {
    setEditing(cls);
    setForm({
      code: cls.code,
      name: cls.name,
      section: cls.section,
      academicYearId: cls.academicYearId,
      departmentId: cls.departmentId,
      classTeacherId: cls.classTeacherId || "",
      capacity: cls.capacity,
      subjectIds: cls.subjects.map((s) => s.subject.id),
    });
    setFormOpen(true);
  };

  const toggleSubject = (subId: string) => {
    setForm((prev) => ({
      ...prev,
      subjectIds: prev.subjectIds.includes(subId)
        ? prev.subjectIds.filter((id) => id !== subId)
        : [...prev.subjectIds, subId],
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/classes/${editing.id}` : "/api/classes";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save class");
        return;
      }
      toast.success(editing ? "Class updated" : "Class created");
      setFormOpen(false);
      loadAll();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/classes/${deleteTarget.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Cannot delete class");
        return;
      }
      toast.success(`Deleted ${deleteTarget.name}`);
      setDeleteTarget(null);
      loadAll();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Class Management</h1>
          <p className="text-sm text-slate-500">
            Configure academic cohorts, assign class teachers, and manage subjects
          </p>
        </div>
        <Button size="sm" onClick={openAdd}>
          <Plus className="h-4 w-4" />
          Create Class
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-xl bg-slate-200/70" />
          ))}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((cls) => (
            <Card key={cls.id} className="flex flex-col justify-between">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge variant="default" className="mb-1.5">
                      {cls.code}
                    </Badge>
                    <CardTitle className="text-base">{cls.name}</CardTitle>
                    <CardDescription>
                      {cls.department.name} · AY {cls.academicYear.name}
                    </CardDescription>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(cls)}>
                      <Pencil className="h-4 w-4 text-indigo-600" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(cls)}>
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex items-center justify-between rounded-lg bg-slate-50 p-2.5">
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <Users className="h-3.5 w-3.5 text-indigo-600" />
                    Students Enrolled
                  </span>
                  <span className="font-semibold text-slate-900">
                    {cls._count.students} / {cls.capacity}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Class Teacher:</span>
                  <span className="font-medium text-slate-800">
                    {cls.classTeacher?.fullName || "Unassigned"}
                  </span>
                </div>
                <div>
                  <span className="mb-1 block text-slate-500">Assigned Subjects:</span>
                  <div className="flex flex-wrap gap-1">
                    {cls.subjects.length === 0 ? (
                      <span className="text-slate-400">None assigned</span>
                    ) : (
                      cls.subjects.map((s) => (
                        <Badge key={s.subject.id} variant="teal">
                          <BookOpen className="mr-1 h-3 w-3" />
                          {s.subject.code}
                        </Badge>
                      ))
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Class" : "Create New Class"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Class Code *</Label>
                <Input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="CS-Y3-A"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Section</Label>
                <Input
                  value={form.section}
                  onChange={(e) => setForm({ ...form, section: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Class Name *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="B.Sc. Computer Science — Year 3"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Department *</Label>
                <Select
                  value={form.departmentId}
                  onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                  required
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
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
                <Label>Class Teacher</Label>
                <Select
                  value={form.classTeacherId}
                  onChange={(e) => setForm({ ...form, classTeacherId: e.target.value })}
                >
                  <option value="">Unassigned</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Capacity</Label>
                <Input
                  type="number"
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
                  min={1}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Assign Subjects</Label>
              <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 p-2.5 max-h-36 overflow-y-auto">
                {subjects.map((sub) => (
                  <label key={sub.id} className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.subjectIds.includes(sub.id)}
                      onChange={() => toggleSubject(sub.id)}
                      className="rounded border-slate-300 text-indigo-600"
                    />
                    <span>
                      {sub.code} — {sub.name}
                    </span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : editing ? "Update Class" : "Create Class"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete Class"
        description={`Delete ${deleteTarget?.name} (${deleteTarget?.code})? Classes with enrolled students cannot be deleted.`}
        loading={saving}
        onConfirm={handleDelete}
      />
    </div>
  );
}
