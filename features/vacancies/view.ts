import type { Vacancy } from "@/shared/api/marketplace";

export const SCHEDULES = ["full_day", "shift", "part_time"] as const;
export type Schedule = (typeof SCHEDULES)[number];

export const TITLE_MAX = 150;
export const DESCRIPTION_MAX = 3000;
export const REQUIREMENTS_MAX = 2000;
export const COVER_MAX = 1000;

/** The position name: its own title, else its template's name, else null (the screen labels it). */
export function vacancyName(
  vacancy: Pick<Vacancy, "title" | "template">,
  templates: readonly { id: number; name: string }[] | undefined,
): string | null {
  const own = vacancy.title?.trim();
  if (own) return own;
  return templates?.find((t) => t.id === vacancy.template)?.name ?? null;
}

/** A 4xx answer is a refusal; anything else (network, 5xx) leaves the outcome unknown. */
export const isRefusal = (status: number | undefined) =>
  status !== undefined && status >= 400 && status < 500 && status !== 401;
