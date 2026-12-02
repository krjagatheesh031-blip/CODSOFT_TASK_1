"use client";

import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { Plus, Search, Pencil, Trash2, Eye, UserCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { formatDate } from "@/lib/utils";

interface TeacherRow {
  id: string;
  teacherId: string;
  fullName: string;
  email: string;
  phone: string;
  qualification: string;
  subjectSpecialty: string;
  departmentId: string;
  joiningDate: string;
  status: "ACTIVE" | "ON_LEAVE" | "INACTIVE";
  department: { id: string; code: string; name: string };
  classes: { id: string; code: string; name: string }[];
}

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<TeacherRow[]>([]);
  const [departments, setDepartments] = useState<{ id: string; code: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [status, setStatus] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TeacherRow | null>(null);
  const [viewing, setViewing] = useState<TeacherRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TeacherRow | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    teacherId: "",
    fullName: "",
    email: "",
    phone: "",
    qualification: "",
    subjectSpecialty: "",
    departmentId: "",
    status: "ACTIVE",
  });

  const fetchTeachers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (departmentId) params.set("departmentId", departmentId);
      if (status) params.set("status", status);
      const res = await fetch(`/api/teachers?${params.toString()}`);
      const data = await res.json();
      if (res.ok) setTeachers(data.teachers || []);
    } catch {
      toast.error("Failed to load teachers");
    } finally {
      setLoading(false);
    }
  }, [search, departmentId, status]);

  useEffect(() => {
    fetch("/api/departments")
      .then((r) => r.json())
      .then((d) => setDepartments(d.departments || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(fetchTeachers, 200);
    return () => clearTimeout(t);
  }, [fetchTeachers]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      teacherId: `TCH-${String(teachers.length + 1).padStart(3, "0")}`,
      fullName: "",
      email: "",
      phone: "",
      qualification: "",
      subjectSpecialty: "",
      departmentId: departments[0]?.id || "",
      status: "ACTIVE",
    });
    setFormOpen(true);
  };

  const openEdit = (t: TeacherRow) => {
    setEditing(t);
    setForm({
      teacherId: t.teacherId,
      fullName: t.fullName,
      email: t.email,
      phone: t.phone,
      qualification: t.qualification,
      subjectSpecialty: t.subjectSpecialty,
      departmentId: t.departmentId,
      status: t.status,
    });
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/teachers/${editing.id}` : "/api/teachers";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save teacher");
        return;
      }
      toast.success(editing ? "Teacher updated" : "Teacher added");
      setFormOpen(false);
      fetchTeachers();
    } catch {
      toast.error("Error saving teacher");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/teachers/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Failed to delete teacher");
        return;
      }
      toast.success(`Deleted ${deleteTarget.fullName}`);
      setDeleteTarget(null);
      fetchTeachers();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Teacher Management</h1>
          <p className="text-sm text-slate-500">
            Manage faculty members, qualifications, and department assignments
          </p>
        </div>
        <Button size="sm" onClick={openAdd}>
          <Plus className="h-4 w-4" />
          Add Teacher
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <UserCircle className="h-4 w-4 text-purple-600" />
              Faculty Directory
            </CardTitle>
            <div className="flex flex-wrap gap-2">
              <div className="relative w-full sm:w-60">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search name, ID, subject..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="w-full sm:w-44"
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
              <Select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full sm:w-36"
              >
                <option value="">All Status</option>
                <option value="ACTIVE">Active</option>
                <option value="ON_LEAVE">On Leave</option>
                <option value="INACTIVE">Inactive</option>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Teacher ID</TableHead>
                <TableHead>Full Name</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Subject Specialty</TableHead>
                <TableHead>Classes</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-slate-400">
                    Loading teachers...
                  </TableCell>
                </TableRow>
              ) : teachers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-slate-400">
                    No teachers found.
                  </TableCell>
                </TableRow>
              ) : (
                teachers.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-mono text-xs font-semibold text-purple-700">
                      {t.teacherId}
                    </TableCell>
                    <TableCell>
                      <p className="font-medium text-slate-900">{t.fullName}</p>
                      <p className="text-xs text-slate-400">{t.email}</p>
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">{t.department.name}</TableCell>
                    <TableCell className="text-xs text-slate-700">{t.subjectSpecialty}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {t.classes.length === 0 ? (
                          <span className="text-xs text-slate-400">None</span>
                        ) : (
                          t.classes.map((c) => (
                            <Badge key={c.id} variant="outline">
                              {c.code}
                            </Badge>
                          ))
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          t.status === "ACTIVE"
                            ? "success"
                            : t.status === "ON_LEAVE"
                            ? "warning"
                            : "destructive"
                        }
                      >
                        {t.status.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => setViewing(t)}>
                          <Eye className="h-4 w-4 text-slate-600" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => openEdit(t)}>
                          <Pencil className="h-4 w-4 text-indigo-600" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(t)}>
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add/Edit Modal */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Teacher" : "Add New Teacher"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Teacher ID *</Label>
                <Input
                  value={form.teacherId}
                  onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Status *</Label>
                <Select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="ACTIVE">Active</option>
                  <option value="ON_LEAVE">On Leave</option>
                  <option value="INACTIVE">Inactive</option>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Full Name *</Label>
              <Input
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Email *</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Phone *</Label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Department *</Label>
              <Select
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                required
              >
                <option value="">Select Department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Qualification *</Label>
                <Input
                  value={form.qualification}
                  onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                  placeholder="Ph.D. / M.Sc."
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Subject Specialty *</Label>
                <Input
                  value={form.subjectSpecialty}
                  onChange={(e) => setForm({ ...form, subjectSpecialty: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : editing ? "Update Teacher" : "Create Teacher"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Profile Modal */}
      <Dialog open={Boolean(viewing)} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{viewing?.fullName}</DialogTitle>
          </DialogHeader>
          {viewing && (
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-slate-400">Teacher ID</p>
                <p className="font-medium">{viewing.teacherId}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Department</p>
                <p className="font-medium">{viewing.department.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Email</p>
                <p className="font-medium">{viewing.email}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Phone</p>
                <p className="font-medium">{viewing.phone}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Qualification</p>
                <p className="font-medium">{viewing.qualification}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Joining Date</p>
                <p className="font-medium">{formatDate(viewing.joiningDate)}</p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-slate-400">Subject Specialty</p>
                <p className="font-medium">{viewing.subjectSpecialty}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete Teacher"
        description={`Are you sure you want to delete ${deleteTarget?.fullName}?`}
        loading={saving}
        onConfirm={handleDelete}
      />
    </div>
  );
}
