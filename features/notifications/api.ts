import { infiniteQueryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { apiRequest } from "@/shared/api/client";
import { nextCursor, notificationPageSchema } from "@/shared/api/marketplace";

const PAGE_SIZE = "20";

/** GET /notifications: paged with `next`, shown in the backend's order. */
export const notificationsQuery = () =>
  infiniteQueryOptions({
    queryKey: ["notifications", "list"],
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams({ page_size: PAGE_SIZE });
      if (pageParam) params.set("cursor", pageParam);
      return apiRequest(`/api/notifications?${params}`, notificationPageSchema, { signal });
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => nextCursor(last.next),
    staleTime: 0,
  });

/**
 * POST /notifications/read (MarkReadRequest, 204). With ids: those; without: all of them
 * ("Without ids marks all as read"). Never retried on its own.
 */
export const markNotificationsRead = (ids?: number[]) =>
  apiRequest("/api/notifications/read", z.null(), { method: "POST", body: ids ? { ids } : {} });
