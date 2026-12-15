import { cn } from "@/shared/lib/cn";

/** Danger pill with a 2px white ring; «99+» above 99 (board 05). The control's label says the count. */
export function CountBadge({ count, className }: { count: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "box-content flex h-[18px] min-w-2 items-center justify-center rounded-full border-2 border-surface bg-danger px-[5px] text-xs font-semibold text-on-primary tabular-nums",
        className,
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
