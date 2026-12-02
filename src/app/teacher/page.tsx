"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Users,
  CalendarCheck,
  FileSpreadsheet,
  ClipboardList,
  Sparkles,
  Trophy,
  Clock,
  MessageSquare,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

interface TeacherDashboardData {
  teacher: {
    fullName: string;
    teacherId: string;
    subjectSpecialty: string;
    department: { name: string };
    classes: { id: string; code: string; name: string; _count: { students: number } }[];
  };
  summary: {
    assignedClasses: number;
    assignedStudents: number;
    todayMarked: number;
    todayPresent: number;
    upcomingExamsCount: number;
    pendingEvaluations: number;
    pendingSkills: number;
    pendingAchievementsCount: number;
  };
  upcomingExams: {
    id: string;
    name: string;
    examType: string;
    examDate: string;
    class: { code: string; name: string };
  }[];
  pendingAchievements: {
    id: string;
    title: string;
    category: string;
    student: { fullName: string; studentId: string };
  }[];
  timetableToday: {
    id: string;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
    classroom: string;
    class: { code: string };
    subject: { code: string; name: string };
  }[];
  recentFeedback: {
    id: string;
    rating: number;
    comments: string;
    createdAt: string;
  }[];
}

export default function TeacherDashboardPage() {
  const [data, setData] = useState<TeacherDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((res) => res.json())
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="h-40 animate-pulse rounded-xl bg-slate-200/70" />;
  if (!data?.teacher) return <p className="text-sm text-slate-500">Unable to load teacher dashboard.</p>;

  const cards = [
    { label: "Assigned Classes", value: data.summary.assignedClasses, icon: BookOpen, color: "bg-indigo-50 text-indigo-600", href: "/teacher/classes" },
    { label: "Total Students", value: data.summary.assignedStudents, icon: Users, color: "bg-purple-50 text-purple-600", href: "/teacher/students" },
    { label: "Today's Attendance", value: `${data.summary.todayPresent}/${data.summary.todayMarked}`, icon: CalendarCheck, color: "bg-teal-50 text-teal-600", href: "/teacher/attendance" },
    { label: "Pending Evaluations", value: data.summary.pendingEvaluations, icon: ClipboardList, color: "bg-amber-50 text-amber-600", href: "/teacher/assignments" },
    { label: "Skill Requests", value: data.summary.pendingSkills, icon: Sparkles, color: "bg-blue-50 text-blue-600", href: "/teacher/skills" },
    { label: "Achievement Reviews", value: data.summary.pendingAchievementsCount, icon: Trophy, color: "bg-rose-50 text-rose-600", href: "/teacher/achievements" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome, {data.teacher.fullName}
          </h1>
          <p className="text-sm text-slate-500">
            {data.teacher.teacherId} · {data.teacher.department.name} · {data.teacher.subjectSpecialty}
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/teacher/courses">Manage Courses</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/teacher/assignments">Grade Assignments</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.label} href={c.href}>
              <Card className="h-full hover:border-indigo-200 hover:shadow-md transition-all">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500">{c.label}</span>
                    <div className={`rounded-lg p-1.5 ${c.color}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="mt-2 text-2xl font-bold text-slate-900">{c.value}</div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="h-4 w-4 text-teal-600" />
              Teaching Schedule
            </CardTitle>
            <CardDescription>Upcoming weekly sessions</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {data.timetableToday.length === 0 ? (
              <p className="text-slate-500">No timetable entries assigned.</p>
            ) : (
              data.timetableToday.map((t) => (
                <div key={t.id} className="flex items-center justify-between rounded-lg border border-slate-100 p-2.5">
                  <div>
                    <p className="font-medium text-slate-900">{t.subject.code} — {t.class.code}</p>
                    <p className="text-slate-500">{t.classroom}</p>
                  </div>
                  <Badge variant="outline">{t.dayOfWeek.slice(0, 3)} {t.startTime}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Trophy className="h-4 w-4 text-amber-600" />
              Pending Achievement Verifications
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {data.pendingAchievements.length === 0 ? (
              <p className="text-slate-500">All achievement submissions reviewed.</p>
            ) : (
              data.pendingAchievements.map((a) => (
                <Link
                  key={a.id}
                  href="/teacher/achievements"
                  className="block rounded-lg border border-slate-100 p-2.5 hover:bg-slate-50"
                >
                  <p className="font-medium text-slate-900">{a.title}</p>
                  <p className="text-slate-500">{a.student.fullName} ({a.student.studentId})</p>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileSpreadsheet className="h-4 w-4 text-indigo-600" />
              Upcoming Exams & Feedback
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {data.upcomingExams.map((exam) => (
              <div key={exam.id} className="flex items-center justify-between rounded-lg bg-slate-50 p-2.5">
                <div>
                  <p className="font-medium text-slate-900">{exam.name}</p>
                  <p className="text-slate-500">{exam.class.code}</p>
                </div>
                <Badge>{formatDate(exam.examDate)}</Badge>
              </div>
            ))}
            {data.recentFeedback.slice(0, 2).map((f) => (
              <div key={f.id} className="rounded-lg border border-slate-100 p-2.5">
                <div className="flex items-center gap-1 text-amber-600 font-semibold">
                  <MessageSquare className="h-3 w-3" /> Rating: {f.rating}/5
                </div>
                <p className="mt-1 text-slate-600 line-clamp-2">{f.comments}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
