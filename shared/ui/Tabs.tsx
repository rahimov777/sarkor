"use client";

import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

export type TabItem<T extends string> = { value: T; label: string; count?: number };

type Props<T extends string> = {
  /** Shared by Tabs and TabPanel to link them. */
  id: string;
  label: string;
  items: readonly TabItem<T>[];
  value: T;
  onValueChange: (value: T) => void;
};

/**
 * In-page tabs. PROVISIONAL LOOK: no board draws them. Board 08 only says "underline slides,
 * 150 ms", so this is that underline with existing tokens. Behaviour is final: arrow keys,
 * Home/End, scrolls sideways on mobile, optional counts.
 */
export function Tabs<T extends string>({ id, label, items, value, onValueChange }: Props<T>) {
  const list = useRef<HTMLDivElement>(null);
  const [line, setLine] = useState<{ left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const measure = () => {
      const tab = el.querySelector<HTMLElement>('[aria-selected="true"]');
      if (tab) setLine({ left: tab.offsetLeft, width: tab.offsetWidth });
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const tab of el.children) observer.observe(tab);
    return () => observer.disconnect();
  }, [value, items]);

  function onKeyDown(e: KeyboardEvent, i: number) {
    const last = items.length - 1;
    const to = {
      ArrowRight: i === last ? 0 : i + 1,
      ArrowLeft: i === 0 ? last : i - 1,
      Home: 0,
      End: last,
    }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    onValueChange(items[to].value);
    const tab = list.current?.querySelectorAll<HTMLElement>('[role="tab"]')[to];
    tab?.focus();
    tab?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  return (
    <div className="overflow-x-auto overflow-y-hidden border-b border-border [scrollbar-width:none]">
      <div ref={list} role="tablist" aria-label={label} className="relative flex w-max min-w-full">
        {items.map((item, i) => {
          const selected = item.value === value;
          return (
            <button
              key={item.value}
              id={`${id}-tab-${item.value}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={selected ? `${id}-panel-${item.value}` : undefined}
              tabIndex={selected ? 0 : -1}
              onClick={() => onValueChange(item.value)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={cn(
                "focus-ring-inset flex min-h-11 min-w-11 items-center justify-center gap-1.5 whitespace-nowrap px-3 text-[15px] font-semibold",
                selected ? "text-primary-strong" : "text-text-secondary",
              )}
            >
              {item.label}
              {item.count !== undefined && <span className="tabular-nums">{item.count}</span>}
            </button>
          );
        })}
        {line && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 h-0.5 bg-primary transition-[left,width] duration-150"
            style={line}
          />
        )}
      </div>
    </div>
  );
}

/** Render only the selected tab's panel. */
export function TabPanel({ id, value, children }: { id: string; value: string; children: ReactNode }) {
  return (
    <div
      id={`${id}-panel-${value}`}
      role="tabpanel"
      tabIndex={0}
      aria-labelledby={`${id}-tab-${value}`}
      className="rounded-sm"
    >
      {children}
    </div>
  );
}
