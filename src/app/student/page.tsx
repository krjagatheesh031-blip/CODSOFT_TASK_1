"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  CalendarCheck,
  CreditCard,
  BookOpen,
  Library,
  ClipboardList,
  Trophy,
  BadgeCheck,
  Sparkles,
  Clock,
  Briefcase,
  Megaphone,
  TrendingUp,
  Code2,
  Database,
  Cloud,
  Brain,
  Terminal,
  MapPin,
} from "lucide-react";
import { ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LmsHeroBanner } from "@/components/lms/lms-hero-banner";
import { LmsCourseCard } from "@/components/lms/lms-course-card";
import { formatCurrency, formatDate } from "@/lib/utils";

interface StudentDashboardData {
  student: {
    studentId: string;
    fullName: string;
    class: { name: string; code: string; classTeacher: { fullName: string } | null };
    department: { name: string };
  };
  summary: {
    attendancePct: number;
    totalDays: number;
    presentDays: number;
    totalFee: number;
    paidFee: number;
    pendingFee: number;
    resultsCount: number;
    upcomingExamsCount: number;
    coursesEnrolled: number;
    assignmentCompletionPct: number;
    pendingAssignments: number;
    totalAchievements: number;
    certificatesEarned: number;
    skillsAcquired: number;
    upcomingClasses: number;
  };
  enrollments: {
    id: string;
    progressPct: number;
    isCompleted: boolean;
    course: {
      id: string;
      code: string;
      title: string;
      category: string;
      level?: string;
      thumbnailUrl?: string | null;
      durationHours?: number;
      instructor: { fullName: string };
    };
  }[];
  achievements: {
    id: string;
    title: string;
    category: string;
    status: string;
    achievementDate: string;
  }[];
  certificates: {
    id: string;
    title: string;
    issuingOrg: string;
    status: string;
    verificationId: string | null;
  }[];
  studentSkills: {
    id: string;
    proficiency: string;
    status: string;
    skill: { name: string; category: string };
  }[];
  timetableEntries: {
    id: string;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
    classroom: string;
    subject: { code: string; name: string };
    teacher: { fullName: string };
  }[];
  internships: {
    id: string;
    title: string;
    companyName: string;
    location: string;
    deadline: string;
  }[];
  announcements: {
    id: string;
    title: string;
    category: string;
    publishedAt: string;
  }[];
  recommendedCourses: {
    id: string;
    code: string;
    title: string;
    description?: string;
    category: string;
    level?: string;
    durationHours?: number;
    thumbnailUrl?: string | null;
    instructor: { fullName: string };
  }[];
}

function getSkillIcon(name: string) {
  const n = name.toLowerCase();
  if (n.includes("sql") || n.includes("database")) return Database;
  if (n.includes("cloud")) return Cloud;
  if (n.includes("ai") || n.includes("machine")) return Brain;
  if (n.includes("python") || n.includes("java") || n.includes("node") || n.includes("react"))
    return Code2;
  return Terminal;
}

export default function StudentDashboardPage() {
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    fetch("/api/dashboard")
      .then((res) => res.json())
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleEnroll = async (courseId: string) => {
    const res = await fetch(`/api/courses/${courseId}/enroll`, { method: "POST" });
    if (res.ok) {
      toast.success("Enrolled in course!");
      load();
    } else {
      toast.error("Could not enroll in course");
    }
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="h-48 animate-pulse rounded-2xl bg-[#EEF2FF]" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      </div>
    );
  }

  if (!data?.student) {
    return <p className="text-sm text-[#64748B]">Unable to load student dashboard.</p>;
  }

  const completedCourses = data.enrollments.filter((e) => e.isCompleted).length;
  const inProgressCourses = data.enrollments.filter(
    (e) => !e.isCompleted && e.progressPct > 0
  ).length;
  const notStartedCourses = data.enrollments.filter((e) => e.progressPct === 0).length;
  const avgProgress =
    data.enrollments.length > 0
      ? Math.round(
          data.enrollments.reduce((acc, e) => acc + e.progressPct, 0) / data.enrollments.length
        )
      : 0;

  const ringData = [
    { name: "Completed", value: avgProgress || 1 },
    { name: "Remaining", value: Math.max(0, 100 - avgProgress) },
  ];

  const primaryLmsCards = [
    {
      label: "Course Progress",
      value: `${avgProgress}%`,
      sub: `${completedCourses} completed · ${inProgressCourses} active`,
      icon: TrendingUp,
      bg: "bg-[#CCFBF1]",
      iconColor: "text-[#0D9488]",
      href: "/student/learning?tab=my-learning",
    },
    {
      label: "Enrolled Courses",
      value: data.summary.coursesEnrolled,
      sub: `${data.summary.pendingAssignments} pending assignments`,
      icon: Library,
      bg: "bg-[#EEF2FF]",
      iconColor: "text-[#4338CA]",
      href: "/student/learning",
    },
    {
      label: "Achievements",
      value: data.summary.totalAchievements,
      sub: "Verified & pending badges",
      icon: Trophy,
      bg: "bg-amber-50",
      iconColor: "text-[#D97706]",
      href: "/student/achievements",
    },
    {
      label: "Certificates",
      value: data.summary.certificatesEarned,
      sub: `${data.summary.skillsAcquired} skills tracked`,
      icon: BadgeCheck,
      bg: "bg-sky-50",
      iconColor: "text-[#0EA5E9]",
      href: "/student/certificates",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#172554]">
            Welcome back, {data.student.fullName}
          </h1>
          <p className="text-sm text-[#64748B]">
            {data.student.studentId} · {data.student.class.name} ({data.student.department.name})
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            href="/student/attendance"
            className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3 py-1.5 font-medium text-[#172554] hover:bg-[#EEF2FF]"
          >
            <CalendarCheck className="h-3.5 w-3.5 text-[#0D9488]" />
            Attendance: {data.summary.attendancePct}%
          </Link>
          <Link
            href="/student/fees"
            className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3 py-1.5 font-medium text-[#172554] hover:bg-[#EEF2FF]"
          >
            <CreditCard className="h-3.5 w-3.5 text-[#D97706]" />
            Fees Due: {formatCurrency(data.summary.pendingFee)}
          </Link>
          <Link
            href="/student/assignments"
            className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3 py-1.5 font-medium text-[#172554] hover:bg-[#EEF2FF]"
          >
            <ClipboardList className="h-3.5 w-3.5 text-[#4338CA]" />
            Assignments: {data.summary.assignmentCompletionPct}%
          </Link>
        </div>
      </div>

      {/* Main LMS Hero Banner */}
      <LmsHeroBanner ctaHref="/student/learning" ctaLabel="Explore Courses" />

      {/* 4 Primary LMS & Portfolio Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {primaryLmsCards.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.label} href={c.href}>
              <Card className="h-full rounded-2xl border-slate-200/80 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#4338CA]/30 hover:shadow-md">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#64748B]">{c.label}</span>
                    <div className={`rounded-xl p-2 ${c.bg}`}>
                      <Icon className={`h-5 w-5 ${c.iconColor}`} />
                    </div>
                  </div>
                  <div className="mt-3 text-3xl font-extrabold text-[#172554]">{c.value}</div>
                  <p className="mt-1 text-xs text-[#94A3B8]">{c.sub}</p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Learning Progress + Upcoming Classes */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="rounded-2xl lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-[#172554]">Learning Progress</CardTitle>
            <CardDescription className="text-[#64748B]">
              Overall completion across enrolled LMS courses
            </CardDescription>
          </CardHeader>
          <CardContent className="grid items-center gap-4 sm:grid-cols-2">
            <div className="relative h-40 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={ringData}
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={62}
                    startAngle={90}
                    endAngle={-270}
                    dataKey="value"
                    stroke="none"
                  >
                    <Cell fill="#0D9488" />
                    <Cell fill="#EEF2FF" />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-extrabold text-[#172554]">{avgProgress}%</span>
                <span className="text-[11px] text-[#64748B]">Overall</span>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between font-medium">
                  <span className="text-[#172554]">Completed</span>
                  <span className="text-[#0D9488] font-bold">{completedCourses}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-[#CCFBF1]">
                  <div
                    className="h-full rounded-full bg-[#0D9488]"
                    style={{
                      width: `${
                        data.enrollments.length
                          ? (completedCourses / data.enrollments.length) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between font-medium">
                  <span className="text-[#172554]">In Progress</span>
                  <span className="text-[#4338CA] font-bold">{inProgressCourses}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-[#EEF2FF]">
                  <div
                    className="h-full rounded-full bg-[#4338CA]"
                    style={{
                      width: `${
                        data.enrollments.length
                          ? (inProgressCourses / data.enrollments.length) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between font-medium">
                  <span className="text-[#172554]">Not Started</span>
                  <span className="text-[#64748B] font-bold">{notStartedCourses}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#94A3B8]"
                    style={{
                      width: `${
                        data.enrollments.length
                          ? (notStartedCourses / data.enrollments.length) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-[#172554]">
                <Clock className="h-4 w-4 text-[#0D9488]" />
                Upcoming Classes
              </CardTitle>
              <CardDescription className="text-[#64748B]">
                Weekly timetable for {data.student.class.code}
              </CardDescription>
            </div>
            <Link
              href="/student/timetable"
              className="text-xs font-semibold text-[#4338CA] hover:underline"
            >
              View Full Schedule
            </Link>
          </CardHeader>
          <CardContent className="grid gap-2.5 sm:grid-cols-2">
            {data.timetableEntries.slice(0, 4).map((t) => (
              <div
                key={t.id}
                className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <Badge className="bg-[#EEF2FF] text-[#4338CA] border-0">
                    {t.dayOfWeek.slice(0, 3)} · {t.startTime}-{t.endTime}
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-[#64748B]">
                    <MapPin className="h-3 w-3 text-[#0D9488]" /> {t.classroom}
                  </span>
                </div>
                <p className="font-bold text-[#172554]">
                  {t.subject.code} — {t.subject.name}
                </p>
                <p className="text-[#64748B]">{t.teacher.fullName}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Recommended & Enrolled Courses */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#172554]">Continue & Explore Courses</h2>
            <p className="text-xs text-[#64748B]">
              Pick up where you left off or discover new courses
            </p>
          </div>
          <Link
            href="/student/learning"
            className="text-xs font-semibold text-[#4338CA] hover:underline"
          >
            Browse All Courses
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {data.enrollments.slice(0, 2).map((en) => (
            <LmsCourseCard
              key={en.id}
              course={{
                ...en.course,
                isEnrolled: true,
                progressPct: en.progressPct,
                isCompleted: en.isCompleted,
              }}
            />
          ))}
          {data.recommendedCourses.slice(0, 2).map((rc) => (
            <LmsCourseCard
              key={rc.id}
              course={{ ...rc, isEnrolled: false }}
              onEnroll={handleEnroll}
            />
          ))}
        </div>
      </div>

      {/* Achievements, Skill Set, Internships & Announcements */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base text-[#172554]">
              <Trophy className="h-4 w-4 text-[#D97706]" />
              Earned Achievements
            </CardTitle>
            <Link href="/student/achievements" className="text-xs font-semibold text-[#4338CA] hover:underline">
              Gallery
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {data.achievements.slice(0, 3).map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between rounded-xl bg-[#EEF2FF]/60 p-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#D97706] shadow-xs">
                    <Trophy className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#172554]">{a.title}</p>
                    <p className="text-[11px] text-[#64748B]">{formatDate(a.achievementDate)}</p>
                  </div>
                </div>
                <Badge variant={a.status === "APPROVED" ? "success" : "warning"}>
                  {a.status}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base text-[#172554]">
              <Sparkles className="h-4 w-4 text-[#4338CA]" />
              My Skill Set
            </CardTitle>
            <Link href="/student/skills" className="text-xs font-semibold text-[#4338CA] hover:underline">
              Manage
            </Link>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2.5 text-xs">
            {data.studentSkills.slice(0, 6).map((s) => {
              const Icon = getSkillIcon(s.skill.name);
              return (
                <div
                  key={s.id}
                  className="flex items-center gap-2 rounded-xl border border-slate-100 bg-[#F8FAFC] p-2.5"
                >
                  <div className="rounded-lg bg-[#EEF2FF] p-1.5 text-[#4338CA]">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#172554]">{s.skill.name}</p>
                    <p className="text-[10px] text-[#0D9488] font-medium">{s.proficiency}</p>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base text-[#172554]">
              <Briefcase className="h-4 w-4 text-[#0D9488]" />
              Careers & Announcements
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {data.internships.slice(0, 2).map((i) => (
              <Link
                key={i.id}
                href="/student/internships"
                className="block rounded-xl border border-slate-100 p-2.5 hover:bg-[#EEF2FF]/40"
              >
                <p className="font-semibold text-[#172554]">{i.title}</p>
                <p className="text-[#64748B]">
                  {i.companyName} · {i.location}
                </p>
              </Link>
            ))}
            {data.announcements.slice(0, 2).map((ann) => (
              <div key={ann.id} className="rounded-xl bg-[#CCFBF1]/40 p-2.5">
                <div className="flex items-center gap-1.5 text-[#0D9488] font-semibold">
                  <Megaphone className="h-3.5 w-3.5" /> {ann.category}
                </div>
                <p className="mt-0.5 font-medium text-[#172554]">{ann.title}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
