import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { cardClass } from "./Cards";

/** Board 09: same footprint as the real card; subtle shimmer, static under reduced motion. */
function Bone({ className }: { className: string }) {
  return <span className={cn("motion-shimmer block bg-surface-alt", className)} />;
}

const line = "rounded-[6px]";

export function TaskCardSkeleton() {
  return (
    <div className={cardClass}>
      <div className="flex justify-between">
        <Bone className="h-[22px] w-18 rounded-sm" />
        <Bone className={`h-3.5 w-16 ${line}`} />
      </div>
      <Bone className={`h-[18px] w-[90%] ${line}`} />
      <Bone className={`h-[18px] w-[60%] ${line}`} />
      <Bone className={`h-[22px] w-[110px] ${line}`} />
      <div className="flex gap-4">
        <Bone className={`h-3.5 w-20 ${line}`} />
        <Bone className={`h-3.5 w-[110px] ${line}`} />
      </div>
    </div>
  );
}

export function OfferCardSkeleton() {
  return (
    <div className={cardClass}>
      <div className="flex gap-3">
        <Bone className="size-12 shrink-0 rounded-full" />
        <div className="flex flex-1 flex-col gap-2">
          <Bone className={`h-4 w-[60%] ${line}`} />
          <Bone className={`h-3.5 w-[80%] ${line}`} />
          <Bone className={`h-3.5 w-1/2 ${line}`} />
        </div>
      </div>
      <Bone className={`h-6 w-[120px] ${line}`} />
      <Bone className={`h-3.5 w-full ${line}`} />
      <Bone className={`h-3.5 w-full ${line}`} />
      <Bone className={`h-3.5 w-[70%] ${line}`} />
      <div className="flex gap-2">
        <Bone className="h-11 w-1/2 rounded-md" />
        <Bone className="h-11 w-1/2 rounded-md" />
      </div>
    </div>
  );
}

export function VacancyCardSkeleton() {
  return (
    <div className={cardClass}>
      <Bone className="h-[22px] w-[90px] rounded-sm" />
      <Bone className={`h-[18px] w-[85%] ${line}`} />
      <Bone className={`h-[22px] w-[140px] ${line}`} />
      <Bone className={`h-3.5 w-1/2 ${line}`} />
      <div className="flex gap-1.5">
        <Bone className="h-[22px] w-[70px] rounded-sm" />
        <Bone className="h-[22px] w-10 rounded-sm" />
      </div>
    </div>
  );
}

export function ProfileHeaderSkeleton() {
  return (
    <div className={cardClass}>
      <div className="flex items-center gap-4">
        <Bone className="size-20 shrink-0 rounded-full" />
        <div className="flex flex-1 flex-col gap-2">
          <Bone className={`h-5 w-[70%] ${line}`} />
          <Bone className="h-[22px] w-[90px] rounded-sm" />
          <Bone className={`h-3.5 w-[60%] ${line}`} />
        </div>
      </div>
      <div className="flex gap-6">
        <Bone className={`h-8 w-15 ${line}`} />
        <Bone className={`h-8 w-15 ${line}`} />
        <Bone className={`h-8 w-15 ${line}`} />
      </div>
    </div>
  );
}

export function ListRowsSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className={cardClass}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 py-1">
          <Bone className="size-10 shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Bone className={`h-3.5 w-[55%] ${line}`} />
            <Bone className={`h-3 w-[85%] ${line}`} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Wrap a group of skeletons: one polite announcement instead of many empty boxes. */
export function SkeletonGroup({ children, className }: { children: ReactNode; className?: string }) {
  const t = useTranslations("common");
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{t("loading")}</span>
      {children}
    </div>
  );
}
