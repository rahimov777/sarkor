"use client";

import { useSyncExternalStore } from "react";

/** The navigation switch (§8.1): 1024px, same as Tailwind's lg. */
const QUERY = "(width >= 64rem)";

const subscribe = (notify: () => void) => {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", notify);
  return () => mq.removeEventListener("change", notify);
};

/** Mobile on the server. Use it only for behaviour; layout belongs in lg: classes. */
export const useIsDesktop = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
