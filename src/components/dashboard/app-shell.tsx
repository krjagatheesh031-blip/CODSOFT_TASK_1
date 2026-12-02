"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  Building2,
  CalendarCheck,
  FileSpreadsheet,
  Award,
  CreditCard,
  FolderKanban,
  BarChart3,
  Settings,
  LogOut,
  Search,
  Bell,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  UserCircle,
  Clock,
  Library,
  ClipboardList,
  Trophy,
  BadgeCheck,
  Sparkles,
  Briefcase,
  MessageSquare,
  Megaphone,
  ShieldCheck,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import type { UserRole } from "@/lib/auth";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavGroup {
  group: string;
  items: NavItem[];
}

const ADMIN_GROUPS: NavGroup[] = [
  {
    group: "Overview",
    items: [{ label: "Dashboard", href: "/admin", icon: LayoutDashboard }],
  },
  {
    group: "Institution",
    items: [
      { label: "Student Management", href: "/admin/students", icon: Users },
      { label: "Teacher Management", href: "/admin/teachers", icon: UserCircle },
      { label: "Departments", href: "/admin/departments", icon: Building2 },
      { label: "Classes & Subjects", href: "/admin/classes", icon: BookOpen },
      { label: "Timetable Management", href: "/admin/timetable", icon: Clock },
    ],
  },
  {
    group: "Learning & Exams",
    items: [
      { label: "LMS & Courses", href: "/admin/courses", icon: Library },
      { label: "Assignments", href: "/admin/assignments", icon: ClipboardList },
      { label: "Examinations", href: "/admin/examinations", icon: FileSpreadsheet },
      { label: "Results", href: "/admin/results", icon: Award },
    ],
  },
  {
    group: "Student Development",
    items: [
      { label: "Achievements", href: "/admin/achievements", icon: Trophy },
      { label: "Certificates", href: "/admin/certificates", icon: BadgeCheck },
      { label: "Skill Management", href: "/admin/skills", icon: Sparkles },
      { label: "Internships", href: "/admin/internships", icon: Briefcase },
    ],
  },
  {
    group: "Operations & Reports",
    items: [
      { label: "Attendance", href: "/admin/attendance", icon: CalendarCheck },
      { label: "Fees & Finance", href: "/admin/fees", icon: CreditCard },
      { label: "Feedback", href: "/admin/feedback", icon: MessageSquare },
      { label: "Announcements", href: "/admin/announcements", icon: Megaphone },
      { label: "Academic Records", href: "/admin/academic-records", icon: FolderKanban },
      { label: "Reports & Analytics", href: "/admin/reports", icon: BarChart3 },
      { label: "Settings & Users", href: "/admin/settings", icon: Settings },
    ],
  },
];

const TEACHER_GROUPS: NavGroup[] = [
  {
    group: "Overview",
    items: [
      { label: "Dashboard", href: "/teacher", icon: LayoutDashboard },
      { label: "My Profile", href: "/teacher/profile", icon: UserCircle },
    ],
  },
  {
    group: "Classes & Attendance",
    items: [
      { label: "My Classes", href: "/teacher/classes", icon: BookOpen },
      { label: "My Students", href: "/teacher/students", icon: Users },
      { label: "Attendance", href: "/teacher/attendance", icon: CalendarCheck },
      { label: "Timetable", href: "/teacher/timetable", icon: Clock },
    ],
  },
  {
    group: "Learning & Assessment",
    items: [
      { label: "Learning Management", href: "/teacher/courses", icon: Library },
      { label: "Assignments", href: "/teacher/assignments", icon: ClipboardList },
      { label: "Examinations", href: "/teacher/examinations", icon: FileSpreadsheet },
      { label: "Student Performance", href: "/teacher/results", icon: Award },
    ],
  },
  {
    group: "Verification & Comms",
    items: [
      { label: "Skill Assessment", href: "/teacher/skills", icon: Sparkles },
      { label: "Achievement Review", href: "/teacher/achievements", icon: Trophy },
      { label: "Certificate Review", href: "/teacher/certificates", icon: BadgeCheck },
      { label: "Feedback", href: "/teacher/feedback", icon: MessageSquare },
      { label: "Announcements", href: "/teacher/announcements", icon: Megaphone },
      { label: "Notifications", href: "/teacher/notifications", icon: Bell },
    ],
  },
];

const STUDENT_GROUPS: NavGroup[] = [
  {
    group: "Overview",
    items: [
      { label: "Dashboard", href: "/student", icon: LayoutDashboard },
      { label: "My Profile", href: "/student/profile", icon: UserCircle },
    ],
  },
  {
    group: "Academics",
    items: [
      { label: "My Timetable", href: "/student/timetable", icon: Clock },
      { label: "My Attendance", href: "/student/attendance", icon: CalendarCheck },
      { label: "My Results", href: "/student/results", icon: Award },
      { label: "Academic History", href: "/student/academic-history", icon: FolderKanban },
    ],
  },
  {
    group: "Learning Hub",
    items: [
      { label: "Explore Courses", href: "/student/learning", icon: Library },
      { label: "My Learning", href: "/student/learning?tab=my-learning", icon: BookOpen },
      { label: "My Assignments", href: "/student/assignments", icon: ClipboardList },
    ],
  },
  {
    group: "Portfolio & Careers",
    items: [
      { label: "My Achievements", href: "/student/achievements", icon: Trophy },
      { label: "My Certificates", href: "/student/certificates", icon: BadgeCheck },
      { label: "My Skills", href: "/student/skills", icon: Sparkles },
      { label: "Internships & Careers", href: "/student/internships", icon: Briefcase },
    ],
  },
  {
    group: "Campus & Finance",
    items: [
      { label: "Feedback", href: "/student/feedback", icon: MessageSquare },
      { label: "My Fees", href: "/student/fees", icon: CreditCard },
      { label: "Notifications", href: "/student/notifications", icon: Bell },
    ],
  },
];

interface AppShellProps {
  user: {
    name: string;
    email: string;
    role: UserRole;
  };
  children: React.ReactNode;
}

interface SearchResults {
  students: { id: string; studentId: string; fullName: string; class: { code: string } }[];
  teachers: { id: string; teacherId: string; fullName: string; subjectSpecialty: string }[];
  classes: { id: string; code: string; name: string }[];
  departments: { id: string; code: string; name: string }[];
}

interface NotifItem {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  link: string | null;
  createdAt: string;
}

export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotifItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResults | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const searchRef = useRef<HTMLDivElement>(null);

  const navGroups =
    user.role === "ADMIN"
      ? ADMIN_GROUPS
      : user.role === "TEACHER"
      ? TEACHER_GROUPS
      : STUDENT_GROUPS;

  const loadNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery.trim())}`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data);
          setSearchOpen(true);
        }
      } catch {
        // ignore
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.success("Signed out successfully");
    router.push("/login");
    router.refresh();
  };

  const markAllRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    loadNotifications();
  };

  const toggleGroup = (group: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const roleBadgeColor =
    user.role === "ADMIN"
      ? "bg-indigo-50 text-indigo-700"
      : user.role === "TEACHER"
      ? "bg-purple-50 text-purple-700"
      : "bg-teal-50 text-teal-700";

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-white border-r border-slate-200/80">
      <div className="flex h-16 items-center gap-2.5 border-b border-slate-100 px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div>
          <span className="text-base font-bold tracking-tight text-slate-900">EduManage</span>
          <span className="block text-[11px] font-medium text-slate-400">
            {user.role === "ADMIN"
              ? "Admin Portal"
              : user.role === "TEACHER"
              ? "Faculty Portal"
              : "Student Portal"}
          </span>
        </div>
      </div>

      <nav className="flex-1 space-y-3 overflow-y-auto px-3 py-4">
        {navGroups.map((grp) => {
          const isCollapsed = collapsedGroups[grp.group];
          return (
            <div key={grp.group} className="space-y-0.5">
              {grp.group !== "Overview" && (
                <button
                  type="button"
                  onClick={() => toggleGroup(grp.group)}
                  className="flex w-full items-center justify-between px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-600"
                >
                  <span>{grp.group}</span>
                  {isCollapsed ? (
                    <ChevronRight className="h-3 w-3" />
                  ) : (
                    <ChevronDown className="h-3 w-3" />
                  )}
                </button>
              )}
              {!isCollapsed &&
                grp.items.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === `/${user.role.toLowerCase()}`
                      ? pathname === item.href
                      : pathname.startsWith(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-all duration-150",
                        active
                          ? "bg-[#EEF2FF] text-[#4338CA] font-semibold shadow-[inset_3px_0_0_0_#4338CA]"
                          : "text-[#64748B] hover:bg-slate-50 hover:text-[#172554]"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active ? "text-[#4338CA]" : "text-[#94A3B8]"
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-slate-100 p-3 space-y-1">
        <Link
          href="/verify-certificate"
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800"
        >
          <ShieldCheck className="h-4 w-4 text-teal-600" />
          <span>Verify Certificate ID</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-red-50 hover:text-red-700"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[80vw]">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-md p-1 text-slate-500 hover:bg-slate-100"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      <div className="flex flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div ref={searchRef} className="relative w-full max-w-md">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => searchResults && setSearchOpen(true)}
                placeholder="Search students, classes, departments..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />

              {searchOpen && searchResults && (
                <div className="absolute left-0 right-0 top-11 z-40 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                  {searchResults.students.length === 0 &&
                  searchResults.teachers.length === 0 &&
                  searchResults.classes.length === 0 &&
                  searchResults.departments.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-slate-500">No matching records found</p>
                  ) : (
                    <div className="max-h-72 space-y-2 overflow-y-auto">
                      {searchResults.students.length > 0 && (
                        <div>
                          <p className="px-2 py-1 text-[11px] font-semibold uppercase text-slate-400">
                            Students
                          </p>
                          {searchResults.students.map((s) => (
                            <Link
                              key={s.id}
                              href={
                                user.role === "ADMIN"
                                  ? `/admin/students/${s.id}`
                                  : `/teacher/students`
                              }
                              onClick={() => setSearchOpen(false)}
                              className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-sm hover:bg-slate-50"
                            >
                              <span className="font-medium text-slate-800">{s.fullName}</span>
                              <span className="text-xs text-slate-400">
                                {s.studentId} · {s.class.code}
                              </span>
                            </Link>
                          ))}
                        </div>
                      )}
                      {searchResults.teachers.length > 0 && (
                        <div>
                          <p className="px-2 py-1 text-[11px] font-semibold uppercase text-slate-400">
                            Teachers
                          </p>
                          {searchResults.teachers.map((t) => (
                            <Link
                              key={t.id}
                              href="/admin/teachers"
                              onClick={() => setSearchOpen(false)}
                              className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-sm hover:bg-slate-50"
                            >
                              <span className="font-medium text-slate-800">{t.fullName}</span>
                              <span className="text-xs text-slate-400">{t.teacherId}</span>
                            </Link>
                          ))}
                        </div>
                      )}
                      {searchResults.classes.length > 0 && (
                        <div>
                          <p className="px-2 py-1 text-[11px] font-semibold uppercase text-slate-400">
                            Classes
                          </p>
                          {searchResults.classes.map((c) => (
                            <Link
                              key={c.id}
                              href={
                                user.role === "ADMIN"
                                  ? "/admin/classes"
                                  : user.role === "TEACHER"
                                  ? "/teacher/classes"
                                  : "/student"
                              }
                              onClick={() => setSearchOpen(false)}
                              className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-sm hover:bg-slate-50"
                            >
                              <span className="font-medium text-slate-800">{c.name}</span>
                              <span className="text-xs text-slate-400">{c.code}</span>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setProfileOpen(false);
                }}
                className="relative rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-11 z-40 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <p className="text-xs font-semibold text-slate-800">
                      Notifications ({unreadCount} unread)
                    </p>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-[11px] font-medium text-indigo-600 hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="mt-2 max-h-64 space-y-2 overflow-y-auto text-xs">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-slate-400">No notifications</p>
                    ) : (
                      notifications.slice(0, 6).map((n) => (
                        <div
                          key={n.id}
                          className={cn(
                            "rounded-lg p-2 transition-colors",
                            n.isRead ? "bg-slate-50 text-slate-600" : "bg-indigo-50/80 text-indigo-950"
                          )}
                        >
                          <p className="font-semibold">{n.title}</p>
                          <p className="mt-0.5 text-[11px] opacity-80">{n.message}</p>
                          <p className="mt-1 text-[10px] text-slate-400">{formatDate(n.createdAt)}</p>
                        </div>
                      ))
                    )}
                  </div>
                  {user.role !== "ADMIN" && (
                    <Link
                      href={`/${user.role.toLowerCase()}/notifications`}
                      onClick={() => setNotifOpen(false)}
                      className="mt-2 block text-center text-xs font-medium text-indigo-600 hover:underline"
                    >
                      View all notifications
                    </Link>
                  )}
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-left transition-colors hover:bg-slate-50"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="hidden sm:block">
                  <p className="text-xs font-semibold leading-none text-slate-800">{user.name}</p>
                  <span
                    className={cn(
                      "mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase",
                      roleBadgeColor
                    )}
                  >
                    {user.role}
                  </span>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-12 z-40 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  <div className="border-b border-slate-100 px-3 py-2">
                    <p className="text-xs font-semibold text-slate-800">{user.name}</p>
                    <p className="truncate text-[11px] text-slate-500">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
