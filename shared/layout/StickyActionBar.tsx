import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

type Props = {
  /** e.g. «Нархи шумо» + price, next to one button. */
  summary?: { label: ReactNode; value: ReactNode };
  /** One button, or two sharing the width (secondary first). Size L, full width. */
  children: ReactNode;
  /** Two buttons on top of each other (M03-Onboarding-done). */
  stacked?: boolean;
  /** Set when a tab bar sits underneath and already pads the safe area. */
  aboveTabBar?: boolean;
};

/**
 * Mobile main action (board 05). Put it in a layout's bottom slot: the slot is sticky, so the bar
 * takes its own space and never hides content. From lg the page shows the action inline instead.
 */
export function StickyActionBar({ summary, children, stacked, aboveTabBar }: Props) {
  return (
    <div
      className={cn(
        "flex gap-2 border-t border-border bg-surface px-4 pt-3 shadow-e1-up lg:hidden",
        aboveTabBar ? "pb-4" : "pb-[max(16px,env(safe-area-inset-bottom))]",
        stacked ? "flex-col items-stretch" : "items-center *:min-w-0 *:flex-1",
      )}
    >
      {summary && (
        // `flex: none` so the price keeps its width and the button takes the rest.
        <div className="mr-1 flex !flex-none flex-col">
          <span className="text-[13px] leading-4 text-text-secondary">{summary.label}</span>
          {summary.value}
        </div>
      )}
      {children}
    </div>
  );
}
