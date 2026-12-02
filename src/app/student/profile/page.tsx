"use client";

import { useEffect, useState } from "react";
import { UserCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

interface StudentProfile {
  studentId: string;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  admissionDate: string;
  parentName: string;
  parentContact: string;
  status: string;
  class: { code: string; name: string };
  department: { name: string };
}

export default function StudentProfilePage() {
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setStudent(d.user?.student || null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="h-40 animate-pulse rounded-xl bg-slate-200/70" />;
  if (!student) return <p className="text-sm text-slate-500">Profile not found.</p>;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Profile</h1>
        <p className="text-sm text-slate-500">Personal & academic enrollment details</p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <UserCircle className="h-5 w-5 text-indigo-600" />
            {student.fullName}
          </CardTitle>
          <Badge variant={student.status === "ACTIVE" ? "success" : "destructive"}>
            {student.status}
          </Badge>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs text-slate-400">Student ID</p>
            <p className="font-mono font-semibold text-indigo-700">{student.studentId}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Class</p>
            <p className="font-medium">
              {student.class.code} — {student.class.name}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Department</p>
            <p className="font-medium">{student.department.name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Admission Date</p>
            <p className="font-medium">{formatDate(student.admissionDate)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Email</p>
            <p className="font-medium">{student.email}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Phone</p>
            <p className="font-medium">{student.phone}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Date of Birth</p>
            <p className="font-medium">{formatDate(student.dateOfBirth)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Gender</p>
            <p className="font-medium">{student.gender}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs text-slate-400">Address</p>
            <p className="font-medium">{student.address}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Parent / Guardian</p>
            <p className="font-medium">{student.parentName}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Guardian Contact</p>
            <p className="font-medium">{student.parentContact}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
