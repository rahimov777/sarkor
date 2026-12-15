"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiRequest } from "@/shared/api/client";
import { ApiError } from "@/shared/api/error";
import { messagePageSchema, messageSchema, nextCursor, type Message } from "@/shared/api/marketplace";
import { z } from "zod";
import {
  hasUnreadFromOthers,
  MAX_HISTORY_PAGES,
  mergeMessages,
  pollAfterId,
  PAGE_SIZE,
  POLL_MS,
  sendFailure,
} from "./messages";

type History = { messages: Message[]; capped: boolean };

export const threadKey = (conversationId: number) => ["chat", "messages", conversationId] as const;

/** Follows `next` from the first page until it ends (or the cap), whichever way the pages run. */
async function readPages(
  conversationId: number,
  params: Record<string, string>,
  signal?: AbortSignal,
): Promise<History> {
  let messages: Message[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < MAX_HISTORY_PAGES; page++) {
    const query = new URLSearchParams({ page_size: String(PAGE_SIZE), ...params });
    if (cursor) query.set("cursor", cursor);
    const data = await apiRequest(`/api/conversations/${conversationId}/messages?${query}`, messagePageSchema, {
      signal,
    });
    messages = mergeMessages(messages, data.results);
    cursor = nextCursor(data.next);
    if (!cursor) return { messages, capped: false };
  }
  return { messages, capped: true };
}

/** A message the user wrote here that the backend hasn't confirmed. */
export type Outgoing = {
  key: string;
  text: string;
  state: "sending" | "refused" | "unknown";
  error?: string;
};

/**
 * One conversation's messages: the history, new ones every POLL_MS while the page is visible,
 * POST /read when something from the other side is unread, and sending text. A send is never
 * repeated on its own; after an unclear failure the user decides.
 */
export function useThread(conversationId: number | null, meId: number, enabled: boolean) {
  const client = useQueryClient();
  const active = enabled && conversationId !== null;
  const history = useQuery({
    queryKey: threadKey(conversationId ?? 0),
    queryFn: ({ signal }) => readPages(conversationId!, {}, signal),
    enabled: active,
    staleTime: Infinity,
  });
  const [outgoing, setOutgoing] = useState<Outgoing[]>([]);
  const polling = useRef(false);
  const reading = useRef(false);

  const merge = useCallback(
    (incoming: Message[]) => {
      if (conversationId === null || !incoming.length) return;
      client.setQueryData<History>(threadKey(conversationId), (old) =>
        old ? { ...old, messages: mergeMessages(old.messages, incoming) } : old,
      );
    },
    [client, conversationId],
  );

  const poll = useCallback(async () => {
    if (conversationId === null || polling.current) return;
    const current = client.getQueryData<History>(threadKey(conversationId));
    if (!current) return;
    polling.current = true;
    try {
      const after = pollAfterId(current.messages);
      const fresh = await readPages(conversationId, after === undefined ? {} : { after: String(after) });
      merge(fresh.messages);
    } catch {
      // A missed poll is simply tried again on the next tick.
    } finally {
      polling.current = false;
    }
  }, [client, conversationId, merge]);

  // New messages while the conversation is on screen; none in a hidden tab or offline.
  useEffect(() => {
    if (!active || !history.data) return;
    const tick = () => {
      if (document.visibilityState === "visible" && navigator.onLine) void poll();
    };
    const timer = window.setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [active, history.data, poll]);

  // POST /read (no body, 204) when something from the other side is unread and the page is seen.
  const messages = history.data?.messages;
  useEffect(() => {
    if (!active || !messages || reading.current || conversationId === null) return;
    if (!hasUnreadFromOthers(messages, meId) || document.visibilityState !== "visible") return;
    reading.current = true;
    apiRequest(`/api/conversations/${conversationId}/read`, z.unknown(), { method: "POST" })
      .then(() => {
        // Shown as read here; the list's unread counts come from the backend.
        client.setQueryData<History>(threadKey(conversationId), (old) =>
          old
            ? {
                ...old,
                messages: old.messages.map((m) =>
                  m.author !== meId && m.read_at === null ? { ...m, read_at: new Date().toISOString() } : m,
                ),
              }
            : old,
        );
        void client.invalidateQueries({ queryKey: ["chat", "conversations"] });
      })
      .catch(() => {
        // Not marked: the unread count stays until the next visit.
      })
      .finally(() => {
        reading.current = false;
      });
  }, [active, client, conversationId, meId, messages]);

  const send = useCallback(
    async (text: string, key: string = crypto.randomUUID()) => {
      if (conversationId === null) return;
      setOutgoing((list) => [...list.filter((o) => o.key !== key), { key, text, state: "sending" }]);
      try {
        const message = await apiRequest(`/api/conversations/${conversationId}/messages`, messageSchema, {
          method: "POST",
          body: { text },
        });
        merge([message]);
        setOutgoing((list) => list.filter((o) => o.key !== key));
        void client.invalidateQueries({ queryKey: ["chat", "conversations"] });
      } catch (error) {
        const status = error instanceof ApiError ? error.status : null;
        const outcome = sendFailure(status);
        const reason = error instanceof ApiError ? Object.values(error.fields)[0]?.[0] : undefined;
        setOutgoing((list) =>
          list.map((o) => (o.key === key ? { ...o, state: outcome, error: reason } : o)),
        );
      }
    },
    [client, conversationId, merge],
  );

  const discard = useCallback((key: string) => setOutgoing((list) => list.filter((o) => o.key !== key)), []);

  return { history, outgoing, send, discard, poll };
}
