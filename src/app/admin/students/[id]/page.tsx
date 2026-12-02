"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, Pencil, CalendarCheck, Award, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatCurrency, formatDate } from "@/lib/utils";

interface StudentDetail {
  id: string;
  studentId: string;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: "MALE" | "FEMALE" | "OTHER";
  address: string;
  admissionDate: string;
  parentName: string;
  parentContact: string;
  status: "ACTIVE" | "INACTIVE";
  classId: string;
  departmentId: string;
  class: { code: string; name: string; classTeacher: { fullName: string } | null };
  department: { code: string; name: string };
  attendances: { id: string; date: string; status: string }[];
  examResults: {
    id: string;
    marksObtained: number;
    maxMarks: number;
    grade: string;
    isPassed: boolean;
    examination: { name: string };
    subject: { code: string; name: string };
  }[];
  fees: {
    id: string;
    title: string;
    totalAmount: number;
    paidAmount: number;
    status: string;
    dueDate: string;
  }[];
}

export default function StudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [classes, setClasses] = useState<{ id: string; code: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formState, setFormState] = useState({
    fullName: "",
    phone: "",
    address: "",
    classId: "",
    parentName: "",
    parentContact: "",
    status: "ACTIVE",
  });

  const loadStudent = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/students/${id}`);
      const data = await res.json();
      if (res.ok) {
        setStudent(data.student);
        setFormState({
          fullName: data.student.fullName,
          phone: data.student.phone,
          address: data.student.address,
          classId: data.student.classId,
          parentName: data.student.parentName,
          parentContact: data.student.parentContact,
          status: data.student.status,
        });
      }
    } catch {
      toast.error("Failed to load student details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudent();
    fetch("/api/classes")
      .then((r) => r.json())
      .then((d) => setClasses(d.classes || []))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/students/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formState),
      });
      if (!res.ok) {
        const d = await res.json();
        toast.error(d.error || "Update failed");
        return;
      }
      toast.success("Student updated");
      setEditOpen(false);
      loadStudent();
    } catch {
      toast.error("Failed to update student");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-48 animate-pulse rounded-xl bg-slate-200/70" />;
  }

  if (!student) {
    return <p className="text-sm text-slate-500">Student not found.</p>;
  }

  const totalAtt = student.attendances.length;
  const presentAtt = student.attendances.filter(
    (a) => a.status === "PRESENT" || a.status === "LATE"
  ).length;
  const attPct = totalAtt > 0 ? Math.round((presentAtt / totalAtt) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="icon">
            <Link href="/admin/students">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {student.fullName}
              </h1>
              <Badge variant={student.status === "ACTIVE" ? "success" : "destructive"}>
                {student.status}
              </Badge>
            </div>
            <p className="text-sm text-slate-500">
              {student.studentId} · {student.class.name} · {student.department.name}
            </p>
          </div>
        </div>
        <Button onClick={() => setEditOpen(true)} size="sm">
          <Pencil className="h-4 w-4" />
          Edit Student
        </Button>
      </div>

      {/* Profile Summary */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Personal & Academic Profile</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-400">Email</p>
              <p className="font-medium text-slate-800">{student.email}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Phone</p>
              <p className="font-medium text-slate-800">{student.phone}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Date of Birth</p>
              <p className="font-medium text-slate-800">{formatDate(student.dateOfBirth)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Gender</p>
              <p className="font-medium text-slate-800">{student.gender}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Admission Date</p>
              <p className="font-medium text-slate-800">{formatDate(student.admissionDate)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Class Teacher</p>
              <p className="font-medium text-slate-800">
                {student.class.classTeacher?.fullName || "Unassigned"}
              </p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-slate-400">Address</p>
              <p className="font-medium text-slate-800">{student.address}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Parent / Guardian</p>
              <p className="font-medium text-slate-800">{student.parentName}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Guardian Contact</p>
              <p className="font-medium text-slate-800">{student.parentContact}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarCheck className="h-4 w-4 text-teal-600" />
              Attendance Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-3xl font-bold text-slate-900">{attPct}%</div>
            <p className="text-xs text-slate-500">
              {presentAtt} present/late out of {totalAtt} recorded days
            </p>
            <div className="max-h-40 space-y-1.5 overflow-y-auto pt-2">
              {student.attendances.slice(0, 6).map((a) => (
                <div key={a.id} className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">{formatDate(a.date)}</span>
                  <Badge
                    variant={
                      a.status === "PRESENT"
                        ? "success"
                        : a.status === "LATE"
                        ? "warning"
                        : "destructive"
                    }
                  >
                    {a.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Exam Results & Fees */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-4 w-4 text-indigo-600" />
              Examination Results
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {student.examResults.length === 0 ? (
              <p className="text-xs text-slate-500">No exam results recorded.</p>
            ) : (
              student.examResults.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 p-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-800">
                      {r.subject.code} — {r.subject.name}
                    </p>
                    <p className="text-xs text-slate-400">{r.examination.name}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">
                      {r.marksObtained}/{r.maxMarks}
                    </span>
                    <Badge variant={r.isPassed ? "success" : "destructive"}>{r.grade}</Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-amber-600" />
              Fee Records
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {student.fees.length === 0 ? (
              <p className="text-xs text-slate-500">No fees assigned.</p>
            ) : (
              student.fees.map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 p-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-800">{f.title}</p>
                    <p className="text-xs text-slate-400">
                      Paid {formatCurrency(f.paidAmount)} / {formatCurrency(f.totalAmount)}
                    </p>
                  </div>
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
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Edit Modal */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Student Information</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-3">
            <div className="space-y-1">
              <Label>Full Name</Label>
              <Input
                value={formState.fullName}
                onChange={(e) => setFormState({ ...formState, fullName: e.target.value })}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Phone</Label>
                <Input
                  value={formState.phone}
                  onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Status</Label>
                <Select
                  value={formState.status}
                  onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                >
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Class</Label>
              <Select
                value={formState.classId}
                onChange={(e) => setFormState({ ...formState, classId: e.target.value })}
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Address</Label>
              <Input
                value={formState.address}
                onChange={(e) => setFormState({ ...formState, address: e.target.value })}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Parent Name</Label>
                <Input
                  value={formState.parentName}
                  onChange={(e) => setFormState({ ...formState, parentName: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Parent Contact</Label>
                <Input
                  value={formState.parentContact}
                  onChange={(e) => setFormState({ ...formState, parentContact: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
