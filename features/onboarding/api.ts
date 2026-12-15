import { queryOptions } from "@tanstack/react-query";
import { apiRequest } from "@/shared/api/client";
import { categoriesSchema, districtsSchema } from "@/shared/api/schemas";

/**
 * GET /api/categories (public reference data, names in the page language).
 * The client sends the page language as Accept-Language, so the locale is part of the key.
 */
export const categoriesQuery = (locale: string) =>
  queryOptions({
    queryKey: ["categories", locale],
    queryFn: ({ signal }) => apiRequest("/api/categories", categoriesSchema, { signal }),
    staleTime: 5 * 60_000,
  });

/** GET /api/districts (public reference data, names in the page language). */
export const districtsQuery = (locale: string) =>
  queryOptions({
    queryKey: ["districts", locale],
    queryFn: ({ signal }) => apiRequest("/api/districts", districtsSchema, { signal }),
    staleTime: 5 * 60_000,
  });
