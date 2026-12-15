import { useSyncExternalStore } from "react";
import { PHONE_PATTERN } from "@/shared/api/schemas";

/**
 * The login in progress. Kept in sessionStorage (this tab only) because switching the language or
 * reloading remounts the page. It never holds a code or a token and is removed after login.
 */
export type PendingLogin = {
  step: "phone" | "code";
  /** +992XXXXXXXXX */
  phone: string;
  /** When another code may be requested (ms). */
  resendAt: number;
};

const KEY = "sarkor.login";
const listeners = new Set<() => void>();
let cache: PendingLogin | null | undefined;

function read(): PendingLogin | null {
  if (cache !== undefined) return cache;
  cache = null;
  try {
    const raw = JSON.parse(window.sessionStorage.getItem(KEY) ?? "null");
    if (raw && PHONE_PATTERN.test(raw.phone) && typeof raw.resendAt === "number") {
      cache = { step: raw.step === "code" ? "code" : "phone", phone: raw.phone, resendAt: raw.resendAt };
    }
  } catch {
    // Storage blocked or damaged: start from the phone step.
  }
  return cache;
}

export function setPendingLogin(next: PendingLogin | null) {
  cache = next;
  try {
    if (next) window.sessionStorage.setItem(KEY, JSON.stringify(next));
    else window.sessionStorage.removeItem(KEY);
  } catch {
    // Storage blocked: it still works until a reload.
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

export const usePendingLogin = () => useSyncExternalStore(subscribe, read, () => null);
