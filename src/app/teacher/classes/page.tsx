"use client";

import { useEffect, useState } from "react";
import { BookOpen, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface ClassRow {
  id: string;
  code: string;
  name: string;
  section: string;
  capacity: number;
  department: { name: string };
  academicYear: { name: string };
  subjects: { subject: { id: string; code: string; name: string } }[];
  _count: { students: number };
}

export default function TeacherClassesPage() {
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/classes")
      .then((r) => r.json())
      .then((d) => setClasses(d.classes || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Assigned Classes</h1>
        <p className="text-sm text-slate-500">
          Classes and subjects assigned to you for the current academic year
        </p>
      </div>

      {loading ? (
        <div className="h-36 animate-pulse rounded-xl bg-slate-200/70" />
      ) : classes.length === 0 ? (
        <p className="text-sm text-slate-500">No classes assigned yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((cls) => (
            <Card key={cls.id}>
              <CardHeader>
                <Badge className="w-fit mb-1">{cls.code}</Badge>
                <CardTitle>{cls.name}</CardTitle>
                <CardDescription>
                  {cls.department.name} · AY {cls.academicYear.name}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex items-center justify-between rounded-lg bg-slate-50 p-2.5">
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <Users className="h-3.5 w-3.5 text-indigo-600" />
                    Students
                  </span>
                  <span className="font-semibold text-slate-900">
                    {cls._count.students} / {cls.capacity}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {cls.subjects.map((s) => (
                    <Badge key={s.subject.id} variant="teal">
                      <BookOpen className="mr-1 h-3 w-3" />
                      {s.subject.code}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
