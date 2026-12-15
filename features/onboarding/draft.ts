import { useSyncExternalStore } from "react";
import { z } from "zod";

/**
 * The onboarding answers not yet saved to the backend. Kept in sessionStorage (this tab only),
 * because switching the language or reloading remounts the page. Same pattern as the pending
 * login in features/auth/pendingLogin.ts.
 *
 * It is a draft, never a source of truth: ids are checked against the loaded API lists before
 * they are used, and it is tied to one user. Nothing here is sent anywhere by itself.
 */
export type OnboardingStep = 1 | 2;
export type OnboardingDraft = { step: OnboardingStep; categories: number[]; districts: number[] };

const KEY = "sarkor.onboarding";
const VERSION = 1;
/** An older draft is dropped rather than resumed. */
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export const EMPTY_DRAFT: OnboardingDraft = { step: 1, categories: [], districts: [] };

const ids = z.array(z.int().positive()).max(200);
const stored = z.object({
  v: z.literal(VERSION),
  user: z.int(),
  savedAt: z.number(),
  step: z.union([z.literal(1), z.literal(2)]),
  categories: ids,
  districts: ids,
});
type Stored = z.infer<typeof stored>;

const unique = (list: number[]) => [...new Set(list)];

const listeners = new Set<() => void>();
/** undefined = not read yet; null = no usable draft. Also the fallback when storage is blocked. */
let cache: Stored | null | undefined;

function read(): Stored | null {
  if (cache !== undefined) return cache;
  cache = null;
  try {
    const parsed = stored.safeParse(JSON.parse(window.sessionStorage.getItem(KEY) ?? "null"));
    if (parsed.success && Date.now() - parsed.data.savedAt < MAX_AGE_MS) cache = parsed.data;
  } catch {
    // Storage blocked or damaged: start from an empty draft.
  }
  return cache;
}

function write(next: Stored | null) {
  cache = next;
  try {
    if (next) window.sessionStorage.setItem(KEY, JSON.stringify(next));
    else window.sessionStorage.removeItem(KEY);
  } catch {
    // Storage blocked: the draft still works until a reload.
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

/** The server has no draft. Distinct from null so the page can wait instead of flashing step 1. */
const SERVER = "server" as const;

/**
 * The signed-in user's draft. `ready` is false during server rendering and hydration, so the
 * first client render matches the server and the draft appears right after (no mismatch).
 */
export function useOnboardingDraft(userId: number) {
  const snapshot = useSyncExternalStore<Stored | null | typeof SERVER>(
    subscribe,
    read,
    () => SERVER,
  );
  const ready = snapshot !== SERVER;
  const own = ready && snapshot && snapshot.user === userId ? snapshot : null;
  const draft: OnboardingDraft = own
    ? { step: own.step, categories: own.categories, districts: own.districts }
    : EMPTY_DRAFT;

  function update(patch: Partial<OnboardingDraft>) {
    const current = read();
    const base = current && current.user === userId ? current : { ...EMPTY_DRAFT };
    const next = { ...base, ...patch };
    write({
      v: VERSION,
      user: userId,
      savedAt: Date.now(),
      step: next.step,
      categories: unique(next.categories),
      districts: unique(next.districts),
    });
  }

  return { ready, draft, update };
}

/** After the user confirms leaving, or after onboarding is completed (B5). */
export function clearOnboardingDraft() {
  write(null);
}
