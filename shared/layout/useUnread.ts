"use client";

import { queryOptions, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { apiRequest } from "@/shared/api/client";
import { conversationSchema, notificationPageSchema } from "@/shared/api/marketplace";
import type { Viewer } from "./nav";

type UserViewer = Extract<Viewer, { kind: "user" }>;

/** Page size for the unread count: the badge counts the unread ones in the newest page only. */
export const UNREAD_SCAN = 50;

/**
 * GET /notifications (first page). There is no unread-count endpoint, so the badge counts the
 * unread ones on this page; past one full page it may undercount, never overcount.
 */
export const unreadNotificationsQuery = () =>
  queryOptions({
    queryKey: ["notifications", "unread"],
    queryFn: async ({ signal }) => {
      const page = await apiRequest(`/api/notifications?page_size=${UNREAD_SCAN}`, notificationPageSchema, {
        signal,
      });
      return page.results.filter((n) => !n.read_at).length;
    },
    staleTime: 30_000,
  });

/** GET /conversations: the same key and schema as the chat list, so both share one read. */
const conversationsForBadge = () =>
  queryOptions({
    queryKey: ["chat", "conversations"],
    queryFn: ({ signal }) => apiRequest("/api/conversations", z.array(conversationSchema), { signal }),
    staleTime: 30_000,
  });

/** The viewer with unread counts from the backend (0 while unknown: no badge, never a guess). */
export function useLiveViewer<V extends Viewer>(viewer: V): V {
  const user = viewer.kind === "user";
  const notes = useQuery({ ...unreadNotificationsQuery(), enabled: user });
  const chats = useQuery({ ...conversationsForBadge(), enabled: user });
  if (!user) return viewer;
  const unreadMessages = (chats.data ?? []).reduce((sum, c) => sum + (c.unread_count ?? 0), 0);
  return { ...(viewer as UserViewer), unreadMessages, unreadNotifications: notes.data ?? 0 } as V;
}
