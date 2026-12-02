"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowLeft,
  PlayCircle,
  FileText,
  CheckCircle2,
  Circle,
  HelpCircle,
  Clock,
  User,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getCourseThumbnail } from "@/lib/lms-assets";

interface CourseDetail {
  id: string;
  code: string;
  title: string;
  description: string;
  category: string;
  level: string;
  durationHours: number;
  thumbnailUrl?: string | null;
  instructor: { fullName: string; email: string };
  modules: {
    id: string;
    title: string;
    description: string | null;
    lessons: {
      id: string;
      title: string;
      content: string | null;
      videoUrl: string | null;
      durationMins: number;
    }[];
  }[];
  resources: {
    id: string;
    title: string;
    resourceType: string;
    fileUrl: string;
  }[];
  quizzes: {
    id: string;
    title: string;
    passingPct: number;
    questions: { id: string; question: string; options: string[] }[];
    attempts: { id: string; scorePct: number; passed: boolean }[];
  }[];
  enrollments: {
    id: string;
    progressPct: number;
    completedLessonIds: string[];
    isCompleted: boolean;
  }[];
}

export default function CourseDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [activeVideo, setActiveVideo] = useState<string | null>(null);
  const [quizModal, setQuizModal] = useState<CourseDetail["quizzes"][0] | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const res = await fetch(`/api/courses/${id}`);
    if (res.ok) {
      const d = await res.json();
      setCourse(d.course);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleEnroll = async () => {
    const res = await fetch(`/api/courses/${id}/enroll`, { method: "POST" });
    if (res.ok) {
      toast.success("Enrolled in course!");
      load();
    }
  };

  const toggleLesson = async (lessonId: string) => {
    const res = await fetch(`/api/courses/${id}/progress`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId }),
    });
    if (res.ok) {
      toast.success("Lesson progress updated");
      load();
    } else {
      const d = await res.json();
      toast.error(d.error || "Enroll in course first");
    }
  };

  const submitQuiz = async () => {
    if (!quizModal) return;
    const answers = quizModal.questions.map((_, i) => quizAnswers[i] ?? 0);
    const res = await fetch(`/api/courses/${id}/progress`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quizId: quizModal.id, answers }),
    });
    const d = await res.json();
    if (res.ok) {
      toast[d.attempt.passed ? "success" : "error"](
        `Quiz Score: ${d.attempt.scorePct}% (${d.attempt.passed ? "PASSED" : "FAILED"})`
      );
      setQuizModal(null);
      load();
    }
  };

  if (loading) return <div className="h-64 animate-pulse rounded-2xl bg-[#EEF2FF]" />;
  if (!course) return <p className="text-sm text-[#64748B]">Course not found.</p>;

  const enrollment = course.enrollments?.[0];
  const completedSet = new Set(enrollment?.completedLessonIds || []);
  const thumb = getCourseThumbnail(course);

  return (
    <div className="space-y-6">
      <Button asChild variant="outline" size="sm">
        <Link href="/student/learning">
          <ArrowLeft className="h-4 w-4" /> Back to Learning Hub
        </Link>
      </Button>

      {/* Course Cover Header */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="grid lg:grid-cols-12">
          <div className="aspect-video lg:aspect-auto lg:col-span-5 bg-[#EEF2FF]">
            <img src={thumb} alt={course.title} className="h-full w-full object-cover" />
          </div>
          <div className="flex flex-col justify-between p-6 lg:col-span-7">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="bg-[#EEF2FF] text-[#4338CA] border-0">{course.category}</Badge>
                <Badge variant="outline">{course.level}</Badge>
                <span className="font-mono text-xs text-[#64748B]">{course.code}</span>
              </div>
              <h1 className="text-2xl font-extrabold text-[#172554]">{course.title}</h1>
              <p className="text-sm leading-relaxed text-[#64748B]">{course.description}</p>
            </div>

            <div className="mt-6 space-y-4">
              <div className="flex flex-wrap items-center gap-5 text-xs text-[#64748B]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#172554]">
                  <User className="h-4 w-4 text-[#4338CA]" /> {course.instructor.fullName}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-[#0D9488]" /> {course.durationHours} Hours
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4 text-[#4338CA]" /> {course.modules.length} Modules
                </span>
              </div>

              {enrollment ? (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-[#172554]">Course Progress</span>
                    <span className="text-[#0D9488]">{enrollment.progressPct}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EEF2FF]">
                    <div
                      className="h-full rounded-full bg-[#0D9488] transition-all duration-500"
                      style={{ width: `${enrollment.progressPct}%` }}
                    />
                  </div>
                </div>
              ) : (
                <Button
                  onClick={handleEnroll}
                  className="bg-[#4338CA] text-white hover:bg-[#3730A3]"
                >
                  Enroll in This Course
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {activeVideo && (
        <Card className="overflow-hidden rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-[#172554]">Video Lesson Player</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
              <iframe src={activeVideo} className="h-full w-full" allowFullScreen title="Lesson" />
            </div>
          </CardContent>
        </Card>
      )}

      {/* 2-Column Distraction-Free Learning Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <h2 className="text-lg font-bold text-[#172554]">Course Curriculum</h2>
          {course.modules.map((mod) => (
            <Card key={mod.id} className="rounded-2xl">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-[#172554]">{mod.title}</CardTitle>
                {mod.description && <CardDescription>{mod.description}</CardDescription>}
              </CardHeader>
              <CardContent className="space-y-2">
                {mod.lessons.map((les) => {
                  const done = completedSet.has(les.id);
                  return (
                    <div
                      key={les.id}
                      className={`flex items-center justify-between rounded-xl border p-3 transition-colors ${
                        done
                          ? "border-[#0D9488]/30 bg-[#CCFBF1]/40"
                          : "border-slate-100 bg-[#F8FAFC]"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => toggleLesson(les.id)}
                          className="transition-transform hover:scale-110"
                          title="Mark complete"
                        >
                          {done ? (
                            <CheckCircle2 className="h-5 w-5 text-[#0D9488]" />
                          ) : (
                            <Circle className="h-5 w-5 text-[#94A3B8]" />
                          )}
                        </button>
                        <div>
                          <p className="text-sm font-semibold text-[#172554]">{les.title}</p>
                          {les.content && (
                            <p className="text-xs text-[#64748B]">{les.content}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-[#94A3B8]">{les.durationMins}m</span>
                        {les.videoUrl && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setActiveVideo(les.videoUrl)}
                            className="bg-[#EEF2FF] text-[#4338CA] hover:bg-indigo-100"
                          >
                            <PlayCircle className="h-4 w-4" /> Watch
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="space-y-4 lg:col-span-4">
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-[#172554]">
                <FileText className="h-4 w-4 text-[#0D9488]" /> PDF & Study Resources
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {course.resources.length === 0 ? (
                <p className="text-[#64748B]">No resources uploaded yet.</p>
              ) : (
                course.resources.map((r) => (
                  <a
                    key={r.id}
                    href={r.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-xl border border-slate-100 p-3 hover:bg-[#EEF2FF]/60"
                  >
                    <span className="font-semibold text-[#4338CA]">{r.title}</span>
                    <Badge variant="outline">{r.resourceType}</Badge>
                  </a>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-[#172554]">
                <HelpCircle className="h-4 w-4 text-[#4338CA]" /> Assessments & Quizzes
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {course.quizzes.length === 0 ? (
                <p className="text-[#64748B]">No quizzes in this course.</p>
              ) : (
                course.quizzes.map((q) => {
                  const last = q.attempts?.[0];
                  return (
                    <div key={q.id} className="rounded-xl border border-slate-100 p-3 space-y-2">
                      <p className="font-bold text-[#172554]">{q.title}</p>
                      {last && (
                        <Badge variant={last.passed ? "success" : "destructive"}>
                          Last Score: {last.scorePct}%
                        </Badge>
                      )}
                      <Button
                        size="sm"
                        className="w-full bg-[#4338CA] text-white hover:bg-[#3730A3]"
                        onClick={() => {
                          setQuizAnswers({});
                          setQuizModal(q);
                        }}
                      >
                        Attempt Quiz
                      </Button>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={Boolean(quizModal)} onOpenChange={(o) => !o && setQuizModal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{quizModal?.title}</DialogTitle>
          </DialogHeader>
          {quizModal && (
            <div className="space-y-4">
              {quizModal.questions.map((q, qIdx) => (
                <div key={q.id} className="space-y-2 text-sm">
                  <p className="font-semibold text-[#172554]">
                    {qIdx + 1}. {q.question}
                  </p>
                  <div className="space-y-1.5">
                    {q.options.map((opt, oIdx) => (
                      <label
                        key={oIdx}
                        className="flex items-center gap-2 rounded-lg border border-slate-100 p-2 text-xs cursor-pointer hover:bg-[#EEF2FF]/50"
                      >
                        <input
                          type="radio"
                          name={`q-${q.id}`}
                          checked={(quizAnswers[qIdx] ?? 0) === oIdx}
                          onChange={() => setQuizAnswers((p) => ({ ...p, [qIdx]: oIdx }))}
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setQuizModal(null)}>
                  Cancel
                </Button>
                <Button onClick={submitQuiz} className="bg-[#4338CA] text-white">
                  Submit Quiz
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
