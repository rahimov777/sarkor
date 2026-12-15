"use client";

import { cn } from "@/shared/lib/cn";

type Props<T extends string> = {
  /** Accessible name; a visible label next to it can be passed as labelledBy instead. */
  label?: string;
  labelledBy?: string;
  value: T;
  onValueChange: (value: T) => void;
  /** 2–4 options. */
  options: readonly { value: T; label: string }[];
};

/** Board 06: surface-alt track, the selected option is white with e1. */
export function SegmentedControl<T extends string>({
  label,
  labelledBy,
  value,
  onValueChange,
  options,
}: Props<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      aria-labelledby={labelledBy}
      className="flex w-full gap-1 rounded-md bg-surface-alt p-1"
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onValueChange(o.value)}
            className={cn(
              // Long words may wrap; padding shrinks on narrow screens before text would overflow.
              "hit-44 min-h-10 min-w-0 flex-1 rounded-sm px-1 py-2 text-sm font-semibold wrap-break-word transition-colors duration-150 sm:px-3",
              active ? "bg-surface text-text-primary shadow-e1" : "text-text-secondary",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
