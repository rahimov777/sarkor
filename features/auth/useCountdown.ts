import { useSyncExternalStore } from "react";

function subscribe(notify: () => void) {
  const timer = setInterval(notify, 250);
  return () => clearInterval(timer);
}

/** Whole seconds left until `until` (ms). 0 once it has passed, and on the server. */
export function useCountdown(until: number): number {
  return useSyncExternalStore(
    subscribe,
    () => Math.max(0, Math.ceil((until - Date.now()) / 1000)),
    () => 0,
  );
}

/** 42 → "0:42" */
export const formatLeft = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
