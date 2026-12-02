import Link from "next/link";
import { Button } from "@/components/ui/button";

interface LmsEmptyStateProps {
  title: string;
  description: string;
  ctaLabel?: string;
  ctaHref?: string;
  onCtaClick?: () => void;
}

export function LmsEmptyState({
  title,
  description,
  ctaLabel,
  ctaHref,
  onCtaClick,
}: LmsEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#CBD5E1] bg-white px-6 py-12 text-center">
      <img
        src="/images/lms/empty-state.svg"
        alt={title}
        className="mb-4 h-32 w-44 object-contain"
      />
      <h3 className="text-base font-bold text-[#172554]">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-[#64748B]">{description}</p>
      {ctaLabel && (
        <div className="mt-4">
          {onCtaClick ? (
            <Button
              size="sm"
              onClick={onCtaClick}
              className="bg-[#4338CA] text-white hover:bg-[#3730A3]"
            >
              {ctaLabel}
            </Button>
          ) : ctaHref ? (
            <Button
              asChild
              size="sm"
              className="bg-[#4338CA] text-white hover:bg-[#3730A3]"
            >
              <Link href={ctaHref}>{ctaLabel}</Link>
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
}
