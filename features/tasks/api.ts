import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { apiRequest } from "@/shared/api/client";
import {
  nextCursor,
  offerListSchema,
  responseSchema,
  reviewPageSchema,
  reviewSchema,
  taskPageSchema,
  taskPhotoSchema,
  taskSchema,
} from "@/shared/api/marketplace";
import { z } from "zod";
import type { NewTaskRequest } from "./newTask";
import type { TaskAction } from "./rules";

/** 204 No Content: the client hands back null. */
const emptySchema = z.null();

/** Feed filters the backend supports: one value each (GET /tasks). */
export type FeedFilters = { type?: string; category?: string; district?: string };

const PAGE_SIZE = "20";

/** GET /tasks: open tasks of other customers, newest first as the backend sends them. */
export const feedQuery = (locale: string, filters: FeedFilters) =>
  infiniteQueryOptions({
    queryKey: ["tasks", "feed", locale, filters],
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams({ page_size: PAGE_SIZE });
      for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
      if (pageParam) params.set("cursor", pageParam);
      return apiRequest(`/api/tasks?${params}`, taskPageSchema, { signal });
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => nextCursor(last.next),
  });

/**
 * GET /tasks/my (paginated, confirmed): only read, never written, so it is the safe way to see
 * whether a publish with an unknown outcome created the task after all.
 */
export const myTasksQuery = (locale: string) =>
  queryOptions({
    queryKey: ["tasks", "my", locale, "check"],
    queryFn: ({ signal }) => apiRequest("/api/tasks/my?page_size=10", taskPageSchema, { signal }),
    staleTime: 0,
  });

/**
 * GET /tasks/my (customer) and GET /tasks/assigned (selected executor): paged, confirmed. Shown in
 * the backend's order; the same key prefix as the feed, so a task action refreshes them too.
 */
export const myListQuery = (locale: string, kind: "my" | "assigned") =>
  infiniteQueryOptions({
    queryKey: ["tasks", kind, locale, "list"],
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams({ page_size: PAGE_SIZE });
      if (pageParam) params.set("cursor", pageParam);
      return apiRequest(`/api/tasks/${kind}?${params}`, taskPageSchema, { signal });
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => nextCursor(last.next),
  });

/** GET /tasks/{id} */
export const taskQuery = (locale: string, id: number) =>
  queryOptions({
    queryKey: ["tasks", "detail", locale, id],
    queryFn: ({ signal }) => apiRequest(`/api/tasks/${id}`, taskSchema, { signal }),
  });

/**
 * GET /tasks/{id}/responses: a plain array (confirmed). The customer gets every offer, an
 * executor only their own, so for an executor this list is "my offer" (or nothing).
 */
export const offersQuery = (locale: string, taskId: number) =>
  queryOptions({
    queryKey: ["tasks", "offers", locale, taskId],
    queryFn: ({ signal }) => apiRequest(`/api/tasks/${taskId}/responses`, offerListSchema, { signal }),
  });

/** POST /tasks/{id}/responses. The price is whole somoni, sent as decimal text. */
export const sendOffer = (taskId: number, body: { price: string; comment?: string }) =>
  apiRequest(`/api/tasks/${taskId}/responses`, responseSchema, { method: "POST", body });

/** DELETE /tasks/{id}/responses/{response_id}: a pending offer, only while the task is open. */
export const withdrawOffer = (taskId: number, responseId: number) =>
  apiRequest(`/api/tasks/${taskId}/responses/${responseId}`, emptySchema, { method: "DELETE" });

/** POST /tasks/{id}/select {response}. Customer only, task open. */
export const selectOffer = (taskId: number, responseId: number) =>
  apiRequest(`/api/tasks/${taskId}/select`, taskSchema, {
    method: "POST",
    body: { response: responseId },
  });

/** Lifecycle actions; who may run which, and when: rules.ts → allowedActions. */
export const runTaskAction = (taskId: number, action: TaskAction) =>
  apiRequest(`/api/tasks/${taskId}/${action}`, taskSchema, { method: "POST" });

/** POST /tasks. The body comes from newTask.ts → toRequest (never `type`). */
export const createTask = (body: NewTaskRequest) =>
  apiRequest("/api/tasks", taskSchema, { method: "POST", body });

/** POST /tasks/{id}/photos (multipart, one image). */
export const uploadTaskPhoto = (taskId: number, file: File) => {
  const form = new FormData();
  form.append("image", file);
  return apiRequest(`/api/tasks/${taskId}/photos`, taskPhotoSchema, { method: "POST", body: form });
};

/** POST /tasks/{id}/reviews (ReviewRequest: rating 1–5, optional text up to 1000). Never retried. */
export const sendReview = (taskId: number, body: { rating: number; text?: string }) =>
  apiRequest(`/api/tasks/${taskId}/reviews`, reviewSchema, { method: "POST", body });

/** Pages read when looking for one review (50 each). */
export const REVIEW_SCAN_PAGES = 5;

/**
 * The viewer's review of this task, if the backend has one. There is no "my review" endpoint, so
 * this reads GET /executors/{id}/reviews ("Reviews an executor got") and matches task and author.
 * null = not found in the pages read (it may still exist further back: the POST would say so).
 */
export const myTaskReviewQuery = (executorId: number, taskId: number, authorId: number) =>
  queryOptions({
    queryKey: ["reviews", "executor", executorId, "task", taskId, "author", authorId],
    queryFn: async ({ signal }) => {
      let cursor: string | undefined;
      for (let page = 0; page < REVIEW_SCAN_PAGES; page++) {
        const query = new URLSearchParams({ page_size: "50" });
        if (cursor) query.set("cursor", cursor);
        const data = await apiRequest(`/api/executors/${executorId}/reviews?${query}`, reviewPageSchema, { signal });
        const found = data.results.find((r) => r.task === taskId && r.author.id === authorId);
        if (found) return found;
        cursor = nextCursor(data.next);
        if (!cursor) return null;
      }
      return null;
    },
  });
