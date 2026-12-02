"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Search, Library, BookOpen, Compass } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { LmsCourseCard } from "@/components/lms/lms-course-card";
import { LmsEmptyState } from "@/components/lms/lms-empty-state";

interface CourseItem {
  id: string;
  code: string;
  title: string;
  description: string;
  category: string;
  durationHours: number;
  level: string;
  thumbnailUrl?: string | null;
  instructor: { fullName: string };
  _count: { modules: number; enrollments: number; resources: number; quizzes: number };
  enrollments: { id: string; progressPct: number; isCompleted: boolean; updatedAt?: string }[];
}

const CATEGORIES = [
  "All",
  "Programming",
  "Web Development",
  "Data Science",
  "Artificial Intelligence",
  "Cloud Computing",
  "Cybersecurity",
  "Design",
  "Business and Management",
];

function LearningHubContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "my-learning" ? "my-learning" : "explore";

  const [section, setSection] = useState<"explore" | "my-learning">(initialTab);
  const [myTab, setMyTab] = useState<"all" | "in-progress" | "completed" | "saved">("all");
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [level, setLevel] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSection(searchParams.get("tab") === "my-learning" ? "my-learning" : "explore");
  }, [searchParams]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("edumanage_saved_courses");
      if (raw) setSavedIds(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  const loadCourses = async () => {
    setLoading(true);
    const res = await fetch("/api/courses");
    if (res.ok) {
      const d = await res.json();
      setCourses(d.courses || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadCourses();
  }, []);

  const handleEnroll = async (id: string) => {
    const res = await fetch(`/api/courses/${id}/enroll`, { method: "POST" });
    if (res.ok) {
      toast.success("Enrolled in course!");
      loadCourses();
    } else {
      toast.error("Failed to enroll");
    }
  };

  const toggleSave = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem("edumanage_saved_courses", JSON.stringify(next));
      return next;
    });
  };

  const filteredExplore = courses.filter((c) => {
    const matchSearch =
      !search.trim() ||
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.code.toLowerCase().includes(search.toLowerCase()) ||
      c.instructor.fullName.toLowerCase().includes(search.toLowerCase());
    const matchCat = category === "All" || c.category === category;
    const matchLevel = level === "All" || c.level === level;
    return matchSearch && matchCat && matchLevel;
  });

  const enrolledCourses = courses.filter((c) => c.enrollments && c.enrollments.length > 0);
  const myLearningFiltered =
    myTab === "saved"
      ? courses.filter((c) => savedIds.includes(c.id))
      : enrolledCourses.filter((c) => {
          const en = c.enrollments[0];
          if (myTab === "in-progress") return !en.isCompleted && en.progressPct > 0;
          if (myTab === "completed") return en.isCompleted;
          return true;
        });

  return (
    <div className="space-y-6">
      {/* Exploration Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#172554] via-[#4338CA] to-[#0D9488] p-6 text-white shadow-md">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-[#CCFBF1]">
              <Compass className="h-3.5 w-3.5" /> EduManage Learning Hub
            </span>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {section === "explore" ? "Explore Courses & Skill Tracks" : "My Learning Workspace"}
            </h1>
            <p className="mt-1 text-sm text-indigo-100">
              {section === "explore"
                ? "Browse curated courses, watch video lessons, and earn verified certificates."
                : "Track your active courses, resume lessons, and review completed tracks."}
            </p>
          </div>
          <div className="flex rounded-xl bg-white/15 p-1 backdrop-blur-xs">
            <button
              type="button"
              onClick={() => setSection("explore")}
              className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                section === "explore"
                  ? "bg-white text-[#172554] shadow-xs"
                  : "text-white hover:bg-white/10"
              }`}
            >
              <Library className="h-4 w-4" /> Explore Courses
            </button>
            <button
              type="button"
              onClick={() => setSection("my-learning")}
              className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                section === "my-learning"
                  ? "bg-white text-[#172554] shadow-xs"
                  : "text-white hover:bg-white/10"
              }`}
            >
              <BookOpen className="h-4 w-4" /> My Learning ({enrolledCourses.length})
            </button>
          </div>
        </div>
      </div>

      {section === "explore" ? (
        <div className="space-y-5">
          {/* Search & Filters */}
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search courses by title, code, or instructor..."
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-40"
              >
                <option value="All">All Levels</option>
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </Select>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  category === cat
                    ? "bg-[#4338CA] text-white shadow-xs"
                    : "bg-white border border-slate-200 text-[#64748B] hover:bg-[#EEF2FF] hover:text-[#4338CA]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-80 animate-pulse rounded-2xl bg-slate-200/70" />
              ))}
            </div>
          ) : filteredExplore.length === 0 ? (
            <LmsEmptyState
              title="No matching courses found"
              description="Try clearing your search query or selecting a different category."
              ctaLabel="Reset Filters"
              onCtaClick={() => {
                setSearch("");
                setCategory("All");
                setLevel("All");
              }}
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredExplore.map((c) => {
                const en = c.enrollments?.[0];
                return (
                  <LmsCourseCard
                    key={c.id}
                    course={{
                      ...c,
                      isEnrolled: Boolean(en),
                      progressPct: en?.progressPct ?? 0,
                      isCompleted: en?.isCompleted ?? false,
                      isSaved: savedIds.includes(c.id),
                    }}
                    onEnroll={handleEnroll}
                    onToggleSave={toggleSave}
                  />
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "all", label: "All Courses" },
                { id: "in-progress", label: "In Progress" },
                { id: "completed", label: "Completed" },
                { id: "saved", label: "Saved Courses" },
              ] as const
            ).map((t) => (
              <Button
                key={t.id}
                size="sm"
                variant={myTab === t.id ? "default" : "outline"}
                onClick={() => setMyTab(t.id)}
                className={
                  myTab === t.id
                    ? "bg-[#4338CA] text-white"
                    : "border-slate-200 text-[#64748B] hover:bg-[#EEF2FF] hover:text-[#4338CA]"
                }
              >
                {t.label}
              </Button>
            ))}
          </div>

          {myLearningFiltered.length === 0 ? (
            <LmsEmptyState
              title="No courses in this tab yet"
              description="Explore the course catalog to enroll or bookmark courses for later."
              ctaLabel="Explore Courses"
              onCtaClick={() => setSection("explore")}
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {myLearningFiltered.map((c) => {
                const en = c.enrollments?.[0];
                return (
                  <LmsCourseCard
                    key={c.id}
                    course={{
                      ...c,
                      isEnrolled: Boolean(en),
                      progressPct: en?.progressPct ?? 0,
                      isCompleted: en?.isCompleted ?? false,
                      isSaved: savedIds.includes(c.id),
                    }}
                    onEnroll={handleEnroll}
                    onToggleSave={toggleSave}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function StudentLearningHubPage() {
  return (
    <Suspense fallback={<div className="h-48 animate-pulse rounded-2xl bg-[#EEF2FF]" />}>
      <LearningHubContent />
    </Suspense>
  );
}
