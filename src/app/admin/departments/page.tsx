"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Building2, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

interface DepartmentRow {
  id: string;
  code: string;
  name: string;
  description: string | null;
  headName: string | null;
  _count: { students: number; teachers: number; classes: number; subjects: number };
}

interface SubjectRow {
  id: string;
  code: string;
  name: string;
  credits: number;
  department: { code: string; name: string };
  teacher: { fullName: string } | null;
}

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<DepartmentRow[]>([]);
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [teachers, setTeachers] = useState<{ id: string; fullName: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const [deptOpen, setDeptOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<DepartmentRow | null>(null);
  const [deleteDept, setDeleteDept] = useState<DepartmentRow | null>(null);
  const [deptForm, setDeptForm] = useState({ code: "", name: "", headName: "", description: "" });

  const [subOpen, setSubOpen] = useState(false);
  const [subForm, setSubForm] = useState({
    code: "",
    name: "",
    credits: 3,
    departmentId: "",
    teacherId: "",
  });

  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [dRes, sRes, tRes] = await Promise.all([
        fetch("/api/departments"),
        fetch("/api/subjects"),
        fetch("/api/teachers"),
      ]);
      const [dData, sData, tData] = await Promise.all([
        dRes.json(),
        sRes.json(),
        tRes.json(),
      ]);
      setDepartments(dData.departments || []);
      setSubjects(sData.subjects || []);
      setTeachers(tData.teachers || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAddDept = () => {
    setEditingDept(null);
    setDeptForm({ code: "", name: "", headName: "", description: "" });
    setDeptOpen(true);
  };

  const openEditDept = (d: DepartmentRow) => {
    setEditingDept(d);
    setDeptForm({
      code: d.code,
      name: d.name,
      headName: d.headName || "",
      description: d.description || "",
    });
    setDeptOpen(true);
  };

  const saveDept = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingDept ? `/api/departments/${editingDept.id}` : "/api/departments";
      const method = editingDept ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(deptForm),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save department");
        return;
      }
      toast.success(editingDept ? "Department updated" : "Department created");
      setDeptOpen(false);
      loadData();
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteDept = async () => {
    if (!deleteDept) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/departments/${deleteDept.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Cannot delete department");
        return;
      }
      toast.success("Department deleted");
      setDeleteDept(null);
      loadData();
    } finally {
      setSaving(false);
    }
  };

  const saveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/subjects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subForm),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to add subject");
        return;
      }
      toast.success("Subject added");
      setSubOpen(false);
      loadData();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Departments & Subjects
          </h1>
          <p className="text-sm text-slate-500">
            Manage academic departments, department heads, and curriculum subjects
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSubForm({
                code: "",
                name: "",
                credits: 3,
                departmentId: departments[0]?.id || "",
                teacherId: "",
              });
              setSubOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Subject
          </Button>
          <Button size="sm" onClick={openAddDept}>
            <Plus className="h-4 w-4" />
            Add Department
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="h-40 animate-pulse rounded-xl bg-slate-200/70" />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {departments.map((d) => (
              <Card key={d.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <Badge variant="secondary" className="mb-1.5">
                        <Building2 className="mr-1 h-3 w-3" />
                        {d.code}
                      </Badge>
                      <CardTitle>{d.name}</CardTitle>
                      <CardDescription>Head: {d.headName || "Not assigned"}</CardDescription>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEditDept(d)}>
                        <Pencil className="h-4 w-4 text-indigo-600" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeleteDept(d)}>
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-xs text-slate-500 line-clamp-2">
                    {d.description || "No description provided."}
                  </p>
                  <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-center text-xs">
                    <div>
                      <p className="font-bold text-slate-900">{d._count.students}</p>
                      <p className="text-slate-400">Students</p>
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">{d._count.teachers}</p>
                      <p className="text-slate-400">Teachers</p>
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">{d._count.classes}</p>
                      <p className="text-slate-400">Classes</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-teal-600" />
                Curriculum Subjects ({subjects.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {subjects.map((sub) => (
                <div
                  key={sub.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {sub.code} — {sub.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {sub.department.name} · {sub.teacher?.fullName || "Unassigned"}
                    </p>
                  </div>
                  <Badge variant="outline">{sub.credits} Cr</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </>
      )}

      {/* Dept Modal */}
      <Dialog open={deptOpen} onOpenChange={setDeptOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingDept ? "Edit Department" : "Add Department"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveDept} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Code *</Label>
                <Input
                  value={deptForm.code}
                  onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })}
                  placeholder="BIO"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Head of Department</Label>
                <Input
                  value={deptForm.headName}
                  onChange={(e) => setDeptForm({ ...deptForm, headName: e.target.value })}
                  placeholder="Dr. Jane Doe"
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Department Name *</Label>
              <Input
                value={deptForm.name}
                onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Description</Label>
              <Input
                value={deptForm.description}
                onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDeptOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Department"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Subject Modal */}
      <Dialog open={subOpen} onOpenChange={setSubOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Curriculum Subject</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveSubject} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Subject Code *</Label>
                <Input
                  value={subForm.code}
                  onChange={(e) => setSubForm({ ...subForm, code: e.target.value })}
                  placeholder="CS201"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Credits</Label>
                <Input
                  type="number"
                  min={1}
                  max={10}
                  value={subForm.credits}
                  onChange={(e) => setSubForm({ ...subForm, credits: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Subject Name *</Label>
              <Input
                value={subForm.name}
                onChange={(e) => setSubForm({ ...subForm, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Department *</Label>
              <Select
                value={subForm.departmentId}
                onChange={(e) => setSubForm({ ...subForm, departmentId: e.target.value })}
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
              <Label>Lead Teacher</Label>
              <Select
                value={subForm.teacherId}
                onChange={(e) => setSubForm({ ...subForm, teacherId: e.target.value })}
              >
                <option value="">Unassigned</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setSubOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Add Subject"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteDept)}
        onOpenChange={(o) => !o && setDeleteDept(null)}
        title="Delete Department"
        description={`Delete ${deleteDept?.name}? Departments with linked students, teachers, or classes cannot be deleted.`}
        loading={saving}
        onConfirm={confirmDeleteDept}
      />
    </div>
  );
}
