"use client";

import Link from "next/link";
import { Clock, User, Bookmark, Play, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getCourseThumbnail } from "@/lib/lms-assets";

export interface LmsCourseCardData {
  id: string;
  code: string;
  title: string;
  description?: string;
  category: string;
  level?: string;
  durationHours?: number;
  thumbnailUrl?: string | null;
  instructor: { fullName: string };
  progressPct?: number;
  isEnrolled?: boolean;
  isCompleted?: boolean;
  isSaved?: boolean;
  modulesCount?: number;
}

interface LmsCourseCardProps {
  course: LmsCourseCardData;
  onEnroll?: (id: string) => void;
  onToggleSave?: (id: string) => void;
}

export function LmsCourseCard({ course, onEnroll, onToggleSave }: LmsCourseCardProps) {
  const thumb = getCourseThumbnail(course);
  const progress = course.progressPct ?? 0;

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(23,37,84,0.04)] transition-all duration-200 hover:-translate-y-1 hover:border-[#4338CA]/30 hover:shadow-[0_12px_24px_rgba(67,56,202,0.1)]">
      {/* 16:9 Course Thumbnail */}
      <div className="relative aspect-video w-full overflow-hidden bg-[#EEF2FF]">
        <img
          src={thumb}
          alt={course.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#172554]/60 via-transparent to-transparent" />
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-[#4338CA] shadow-xs">
            {course.category}
          </span>
        </div>
        {course.level && (
          <div className="absolute right-3 top-3">
            <Badge
              variant="outline"
              className="border-white/30 bg-[#172554]/80 text-[10px] font-semibold text-white backdrop-blur-xs"
            >
              {course.level}
            </Badge>
          </div>
        )}
        {onToggleSave && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onToggleSave(course.id);
            }}
            aria-label="Save course"
            className={`absolute bottom-3 right-3 rounded-full p-1.5 backdrop-blur-xs transition-colors ${
              course.isSaved
                ? "bg-[#4338CA] text-white"
                : "bg-white/85 text-[#172554] hover:bg-white"
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${course.isSaved ? "fill-current" : ""}`} />
          </button>
        )}
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#64748B]">
            <span className="font-mono text-[#4338CA]">{course.code}</span>
            {course.durationHours && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3 text-[#0D9488]" />
                {course.durationHours}h
              </span>
            )}
          </div>

          <Link
            href={`/student/learning/${course.id}`}
            className="block text-base font-bold leading-snug text-[#172554] transition-colors group-hover:text-[#4338CA] line-clamp-2"
          >
            {course.title}
          </Link>

          {course.description && (
            <p className="text-xs leading-relaxed text-[#64748B] line-clamp-2">
              {course.description}
            </p>
          )}
        </div>

        <div className="mt-4 space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span className="inline-flex items-center gap-1.5 truncate">
              <User className="h-3.5 w-3.5 text-[#4338CA]" />
              {course.instructor.fullName}
            </span>
            {course.isCompleted && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#CCFBF1] px-2 py-0.5 text-[11px] font-semibold text-[#0D9488]">
                <CheckCircle2 className="h-3 w-3" /> Completed
              </span>
            )}
          </div>

          {course.isEnrolled ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#64748B]">Progress</span>
                <span className="font-bold text-[#0D9488]">{progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF2FF]">
                <div
                  className="h-full rounded-full bg-[#0D9488] transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <Button
                asChild
                size="sm"
                className="w-full bg-[#4338CA] text-white hover:bg-[#3730A3]"
              >
                <Link href={`/student/learning/${course.id}`}>
                  <Play className="h-3.5 w-3.5" /> Continue Learning
                </Link>
              </Button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Button
                asChild
                size="sm"
                variant="outline"
                className="flex-1 border-slate-200 text-[#172554] hover:bg-[#EEF2FF] hover:text-[#4338CA]"
              >
                <Link href={`/student/learning/${course.id}`}>Details</Link>
              </Button>
              {onEnroll && (
                <Button
                  size="sm"
                  onClick={() => onEnroll(course.id)}
                  className="flex-1 bg-[#4338CA] text-white hover:bg-[#3730A3]"
                >
                  Enroll <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
