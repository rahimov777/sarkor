"use client";

import { useRef } from "react";

/**
 * Radix only returns focus to its own Dialog.Trigger. Our sheets are opened by any control,
 * so remember what had focus on open and give it back on close.
 * Spread the result on Dialog.Content.
 */
export function useReturnFocus() {
  const opener = useRef<HTMLElement | null>(null);
  return {
    onOpenAutoFocus: () => {
      opener.current = document.activeElement as HTMLElement | null;
    },
    onCloseAutoFocus: (e: Event) => {
      e.preventDefault();
      opener.current?.focus();
    },
  };
}
