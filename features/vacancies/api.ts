import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { apiRequest } from "@/shared/api/client";
import {
  applicationPageSchema,
  applicationSchema,
  nextCursor,
  vacancyPageSchema,
  vacancySchema,
  vacancyTemplatesSchema,
  type Application,
  type Vacancy,
} from "@/shared/api/marketplace";

/**
 * Vacancies, exactly as the live OpenAPI schema documents them (GET/POST /vacancies, GET/PATCH
 * /vacancies/{id}, close, extend, apply, applications, GET /vacancies/my, GET
 * /vacancies/applications/my, GET /vacancy-templates). Writes are never retried on their own.
 */

const PAGE_SIZE = "20";

export type VacancyFilters = { district?: string; schedule?: string; template?: string };
export const FILTER_KEYS = ["schedule", "district", "template"] as const;

/** GET /vacancies with the documented filters; paged with `next`, in the backend's order. */
export const vacanciesQuery = (locale: string, filters: VacancyFilters) =>
  infiniteQueryOptions({
    queryKey: ["vacancies", "list", locale, filters],
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams({ page_size: PAGE_SIZE });
      for (const key of FILTER_KEYS) if (filters[key]) params.set(key, filters[key]);
      if (pageParam) params.set("cursor", pageParam);
      return apiRequest(`/api/vacancies?${params}`, vacancyPageSchema, { signal });
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => nextCursor(last.next),
    staleTime: 0,
  });

/** GET /vacancies/{id}. */
export const vacancyQuery = (locale: string, id: number) =>
  queryOptions({
    queryKey: ["vacancies", "one", locale, id],
    queryFn: ({ signal }) => apiRequest(`/api/vacancies/${id}`, vacancySchema, { signal }),
    staleTime: 0,
  });

/** GET /vacancy-templates (reference data, names in the page language). */
export const templatesQuery = (locale: string) =>
  queryOptions({
    queryKey: ["vacancy-templates", locale],
    queryFn: ({ signal }) => apiRequest("/api/vacancy-templates", vacancyTemplatesSchema, { signal }),
    staleTime: 5 * 60_000,
  });

const myVacanciesSchema = z.union([vacancyPageSchema, z.array(vacancySchema), vacancySchema]);

/**
 * GET /vacancies/my. The schema documents a single Vacancy with no paging; a page or a plain list
 * is read the same way. Whatever comes back is shown as a list; nothing is added to it.
 */
export function toVacancyList(data: z.infer<typeof myVacanciesSchema>): Vacancy[] {
  if (Array.isArray(data)) return data;
  if ("results" in data) return data.results;
  return [data];
}
export const myVacanciesQuery = (locale: string) =>
  queryOptions({
    queryKey: ["vacancies", "my", locale],
    queryFn: async ({ signal }) =>
      toVacancyList(await apiRequest("/api/vacancies/my", myVacanciesSchema, { signal })),
    staleTime: 0,
  });

/** GET /vacancies/applications/my: the viewer's own applications. */
export const myApplicationsQuery = () =>
  infiniteQueryOptions({
    queryKey: ["vacancies", "applications", "my", "list"],
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams({ page_size: PAGE_SIZE });
      if (pageParam) params.set("cursor", pageParam);
      return apiRequest(`/api/vacancies/applications/my?${params}`, applicationPageSchema, { signal });
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => nextCursor(last.next),
    staleTime: 0,
  });

/** Pages of 50 read when looking for the viewer's application to one vacancy. */
export const APPLICATION_SCAN_PAGES = 5;

/**
 * The viewer's application to this vacancy, read from GET /vacancies/applications/my (there is no
 * per-vacancy endpoint). null = not among the pages read; the backend still refuses a repeat.
 */
export const myApplicationForQuery = (vacancyId: number) =>
  queryOptions({
    queryKey: ["vacancies", "applications", "my", "for", vacancyId],
    queryFn: async ({ signal }): Promise<Application | null> => {
      let cursor: string | undefined;
      for (let page = 0; page < APPLICATION_SCAN_PAGES; page++) {
        const params = new URLSearchParams({ page_size: "50" });
        if (cursor) params.set("cursor", cursor);
        const data = await apiRequest(`/api/vacancies/applications/my?${params}`, applicationPageSchema, { signal });
        const found = data.results.find((a) => a.vacancy === vacancyId);
        if (found) return found;
        cursor = nextCursor(data.next);
        if (!cursor) return null;
      }
      return null;
    },
    staleTime: 0,
  });

/** GET /vacancies/{id}/applications (the employer's view). */
export const vacancyApplicationsQuery = (vacancyId: number) =>
  infiniteQueryOptions({
    queryKey: ["vacancies", "applications", "of", vacancyId],
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams({ page_size: PAGE_SIZE });
      if (pageParam) params.set("cursor", pageParam);
      return apiRequest(`/api/vacancies/${vacancyId}/applications?${params}`, applicationPageSchema, { signal });
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => nextCursor(last.next),
    staleTime: 0,
  });

/** VacancyRequest / PatchedVacancyRequest. */
export type VacancyBody = {
  template?: number | null;
  title?: string;
  salary?: string | null;
  district_id: number;
  schedule: "full_day" | "shift" | "part_time";
  description?: string;
  requirements?: string;
};

export const createVacancy = (body: VacancyBody) =>
  apiRequest("/api/vacancies", vacancySchema, { method: "POST", body });

export const updateVacancy = (id: number, body: Partial<VacancyBody>) =>
  apiRequest(`/api/vacancies/${id}`, vacancySchema, { method: "PATCH", body });

export const vacancyAction = (id: number, action: "close" | "extend") =>
  apiRequest(`/api/vacancies/${id}/${action}`, vacancySchema, { method: "POST" });

/** POST /vacancies/{id}/apply (ApplicationRequest: optional cover_text up to 1000). */
export const applyToVacancy = (id: number, coverText: string) =>
  apiRequest(`/api/vacancies/${id}/apply`, applicationSchema, {
    method: "POST",
    body: coverText ? { cover_text: coverText } : {},
  });

/** PATCH /vacancies/{id}/applications/{application_id} with "invited" or "rejected". */
export const setApplicationStatus = (vacancyId: number, applicationId: number, status: "invited" | "rejected") =>
  apiRequest(`/api/vacancies/${vacancyId}/applications/${applicationId}`, applicationSchema, {
    method: "PATCH",
    body: { status },
  });
