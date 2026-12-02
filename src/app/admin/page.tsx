"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  UserCircle,
  BookOpen,
  CalendarCheck,
  CreditCard,
  FileSpreadsheet,
  ArrowUpRight,
  Clock,
  Library,
  BadgeCheck,
  Briefcase,
  ShieldAlert,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";

interface AdminDashboardData {
  summary: {
    totalStudents: number;
    totalTeachers: number;
    totalDepartments: number;
    totalClasses: number;
    activeCourses: number;
    totalEnrollments: number;
    todayAttendanceRate: number;
    todayPresent: number;
    todayTotal: number;
    pendingFeesCount: number;
    pendingFeesAmount: number;
    upcomingExamsCount: number;
    totalCertificates: number;
    pendingVerifications: number;
    activeInternships: number;
  };
  enrollmentChart: { name: string; fullName: string; students: number; teachers: number }[];
  attendanceChart: { date: string; present: number; absent: number; late: number }[];
  skillDistribution: { level: string; count: number }[];
  feeSummary: {
    totalExpected: number;
    totalCollected: number;
    pendingAmount: number;
    paidCount: number;
    partialCount: number;
    pendingCount: number;
  };
  recentStudents: {
    id: string;
    studentId: string;
    fullName: string;
    status: string;
    class: { name: string; code: string };
  }[];
  upcomingExams: {
    id: string;
    name: string;
    examType: string;
    examDate: string;
    class: { name: string; code: string };
  }[];
  recentActivities: {
    id: string;
    description: string;
    createdAt: string;
    user: { name: string } | null;
  }[];
}

const FEE_COLORS = ["#10b981", "#f59e0b", "#ef4444"];

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((res) => res.json())
      .then((d) => setData(d))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-200/70" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) return <p className="text-sm text-slate-500">Unable to load dashboard metrics.</p>;

  const statCards = [
    { label: "Total Students", value: data.summary.totalStudents, sub: `${data.summary.totalDepartments} departments`, icon: Users, accent: "bg-indigo-50 text-indigo-600", href: "/admin/students" },
    { label: "Total Teachers", value: data.summary.totalTeachers, sub: `${data.summary.totalClasses} classes`, icon: UserCircle, accent: "bg-purple-50 text-purple-600", href: "/admin/teachers" },
    { label: "Active Courses", value: data.summary.activeCourses, sub: `${data.summary.totalEnrollments} LMS enrollments`, icon: Library, accent: "bg-blue-50 text-blue-600", href: "/admin/courses" },
    { label: "Today's Attendance", value: `${data.summary.todayAttendanceRate}%`, sub: `${data.summary.todayPresent}/${data.summary.todayTotal} present`, icon: CalendarCheck, accent: "bg-emerald-50 text-emerald-600", href: "/admin/attendance" },
    { label: "Pending Fees", value: formatCurrency(data.summary.pendingFeesAmount), sub: `${data.summary.pendingFeesCount} accounts due`, icon: CreditCard, accent: "bg-amber-50 text-amber-600", href: "/admin/fees" },
    { label: "Certificates Issued", value: data.summary.totalCertificates, sub: "Verified credentials", icon: BadgeCheck, accent: "bg-teal-50 text-teal-600", href: "/admin/certificates" },
    { label: "Pending Verifications", value: data.summary.pendingVerifications, sub: "Achievements & certs", icon: ShieldAlert, accent: "bg-rose-50 text-rose-600", href: "/admin/achievements" },
    { label: "Active Internships", value: data.summary.activeInternships, sub: `${data.summary.upcomingExamsCount} upcoming exams`, icon: Briefcase, accent: "bg-sky-50 text-sky-600", href: "/admin/internships" },
  ];

  const feePieData = [
    { name: "Paid", value: data.feeSummary.paidCount },
    { name: "Partial", value: data.feeSummary.partialCount },
    { name: "Pending", value: data.feeSummary.pendingCount },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Institutional Admin Dashboard
          </h1>
          <p className="text-sm text-slate-500">
            Real-time overview of academics, LMS, verifications, careers, and finance
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/announcements">+ Announcement</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/admin/students/new">+ Add Student</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} href={card.href}>
              <Card className="h-full hover:shadow-md hover:border-indigo-200/80 transition-all">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500">{card.label}</span>
                    <div className={`rounded-lg p-1.5 ${card.accent}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="mt-2 text-2xl font-bold text-slate-900">{card.value}</div>
                  <p className="mt-0.5 text-[11px] text-slate-400">{card.sub}</p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Enrollment by Department</CardTitle>
            <CardDescription>Student and faculty distribution</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.enrollmentChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#64748b" }} />
                <YAxis tick={{ fontSize: 12, fill: "#64748b" }} allowDecimals={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="students" name="Students" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                <Bar dataKey="teachers" name="Teachers" fill="#14b8a6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Fee Collection Summary</CardTitle>
            <CardDescription>
              Collected {formatCurrency(data.feeSummary.totalCollected)} of{" "}
              {formatCurrency(data.feeSummary.totalExpected)}
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={feePieData} cx="50%" cy="45%" innerRadius={52} outerRadius={80} paddingAngle={4} dataKey="value">
                  {feePieData.map((_, idx) => (
                    <Cell key={idx} fill={FEE_COLORS[idx % FEE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Attendance Overview (Last 7 Days)</CardTitle>
          </CardHeader>
          <CardContent className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.attendanceChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#64748b" }} />
                <YAxis tick={{ fontSize: 12, fill: "#64748b" }} allowDecimals={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="present" name="Present" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="late" name="Late" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="absent" name="Absent" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Institution Skill Distribution</CardTitle>
            <CardDescription>Student skills by proficiency level</CardDescription>
          </CardHeader>
          <CardContent className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.skillDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="level" tick={{ fontSize: 12, fill: "#64748b" }} />
                <YAxis tick={{ fontSize: 12, fill: "#64748b" }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" name="Skills" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle>Recent Registrations</CardTitle>
            <Link href="/admin/students" className="text-xs font-medium text-indigo-600 hover:underline flex items-center gap-0.5">
              All <ArrowUpRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.recentStudents.map((s) => (
              <Link key={s.id} href={`/admin/students/${s.id}`} className="flex items-center justify-between rounded-lg border border-slate-100 p-2.5 hover:bg-slate-50">
                <div>
                  <p className="text-sm font-medium text-slate-900">{s.fullName}</p>
                  <p className="text-xs text-slate-500">{s.studentId} · {s.class.code}</p>
                </div>
                <Badge variant={s.status === "ACTIVE" ? "success" : "outline"}>{s.status}</Badge>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle>Upcoming Examinations</CardTitle>
            <Link href="/admin/examinations" className="text-xs font-medium text-indigo-600 hover:underline flex items-center gap-0.5">
              Manage <ArrowUpRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.upcomingExams.map((exam) => (
              <div key={exam.id} className="flex items-center justify-between rounded-lg border border-slate-100 p-2.5">
                <div>
                  <p className="text-sm font-medium text-slate-900">{exam.name}</p>
                  <p className="text-xs text-slate-500">{exam.class.code} · {exam.examType}</p>
                </div>
                <Badge variant="default">{formatDate(exam.examDate)}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent System Activities</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.recentActivities.map((act) => (
              <div key={act.id} className="flex items-start gap-2.5 text-xs">
                <div className="mt-0.5 rounded-full bg-indigo-50 p-1 text-indigo-600">
                  <Clock className="h-3 w-3" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-slate-700 leading-snug">{act.description}</p>
                  <p className="text-[11px] text-slate-400">
                    {formatDate(act.createdAt)} {act.user ? `· ${act.user.name}` : ""}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
