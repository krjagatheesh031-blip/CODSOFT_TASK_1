"use client";

import Link from "next/link";
import { BookOpen, GraduationCap, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface LmsHeroBannerProps {
  ctaHref?: string;
  ctaLabel?: string;
  onCtaClick?: () => void;
}

export function LmsHeroBanner({
  ctaHref = "/student/learning",
  ctaLabel = "Explore Courses",
  onCtaClick,
}: LmsHeroBannerProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#172554] via-[#4338CA] to-[#0D9488] p-6 text-white shadow-lg sm:p-8">
      {/* Subtle floating decorative shapes */}
      <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-40 w-40 rounded-full bg-[#CCFBF1]/10 blur-xl" />

      <div className="relative z-10 grid items-center gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-[#CCFBF1] backdrop-blur-xs">
            <Sparkles className="h-3.5 w-3.5" />
            <span>EduManage Smart Learning Hub</span>
          </div>

          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Learn. Grow. Achieve.
          </h2>

          <p className="max-w-xl text-sm leading-relaxed text-indigo-100 sm:text-base">
            Explore new skills, discover opportunities, and build your future through learning.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {onCtaClick ? (
              <Button
                onClick={onCtaClick}
                className="bg-white text-[#172554] hover:bg-[#EEF2FF] font-semibold shadow-sm"
              >
                {ctaLabel}
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                asChild
                className="bg-white text-[#172554] hover:bg-[#EEF2FF] font-semibold shadow-sm"
              >
                <Link href={ctaHref}>
                  {ctaLabel}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            )}

            <div className="flex items-center gap-4 text-xs text-indigo-100/90">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-4 w-4 text-[#CCFBF1]" /> Self-paced Modules
              </span>
              <span className="inline-flex items-center gap-1.5">
                <GraduationCap className="h-4 w-4 text-[#CCFBF1]" /> Verified Certificates
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="relative mx-auto max-w-sm overflow-hidden rounded-xl border border-white/20 bg-white/10 p-1.5 shadow-xl backdrop-blur-xs">
            <img
              src="/images/lms/hero-learning.jpg"
              alt="Student studying with laptop and educational resources"
              className="aspect-video w-full rounded-lg object-cover"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
