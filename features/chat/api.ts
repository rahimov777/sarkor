import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { apiRequest } from "@/shared/api/client";
import { conversationSchema } from "@/shared/api/marketplace";

/** The list re-reads itself while it is on screen: a whole plain array, so no order is assumed. */
export const CONVERSATIONS_REFRESH_MS = 30_000;

/** GET /conversations: a plain array (live schema). Nothing in it is translated. */
export const conversationsQuery = () =>
  queryOptions({
    queryKey: ["chat", "conversations"],
    queryFn: ({ signal }) =>
      apiRequest("/api/conversations", z.array(conversationSchema), { signal }),
  });

/**
 * POST /conversations with the accepted offer (StartConversationRequest: `response` or
 * `application`; the backend confirmed exactly one of them). Never retried on its own: after an
 * unclear failure the list is read again instead, so a conversation is never created twice.
 */
export const startConversation = (responseId: number) =>
  apiRequest("/api/conversations", conversationSchema, {
    method: "POST",
    body: { response: responseId },
  });

/** POST /conversations with an application (StartConversationRequest.application). Never retried. */
export const startApplicationConversation = (applicationId: number) =>
  apiRequest("/api/conversations", conversationSchema, {
    method: "POST",
    body: { application: applicationId },
  });
