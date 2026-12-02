"use client";

import { useEffect, useState } from "react";
import { UserCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

interface TeacherProfile {
  teacherId: string;
  fullName: string;
  email: string;
  phone: string;
  qualification: string;
  subjectSpecialty: string;
  joiningDate: string;
  status: string;
  department: { name: string };
}

export default function TeacherProfilePage() {
  const [teacher, setTeacher] = useState<TeacherProfile | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setTeacher(d.user?.teacher || null));
  }, []);

  if (!teacher) return <div className="h-40 animate-pulse rounded-xl bg-slate-200/70" />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Faculty Profile</h1>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <UserCircle className="h-5 w-5 text-purple-600" />
            {teacher.fullName}
          </CardTitle>
          <Badge variant="success">{teacher.status}</Badge>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs text-slate-400">Teacher ID</p>
            <p className="font-mono font-semibold text-purple-700">{teacher.teacherId}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Department</p>
            <p className="font-medium">{teacher.department.name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Email</p>
            <p className="font-medium">{teacher.email}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Phone</p>
            <p className="font-medium">{teacher.phone}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Qualification</p>
            <p className="font-medium">{teacher.qualification}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Joining Date</p>
            <p className="font-medium">{formatDate(teacher.joiningDate)}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs text-slate-400">Subject Specialty</p>
            <p className="font-medium">{teacher.subjectSpecialty}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
