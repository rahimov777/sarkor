import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { apiRequest } from "@/shared/api/client";
import { ApiError } from "@/shared/api/error";
import { meSchema, verifyResultSchema, type MePatch } from "@/shared/api/schemas";

const post = { method: "POST" } as const;

export const requestOtp = (phone: string) =>
  apiRequest("/api/auth/otp/request", z.object({ sent: z.literal(true) }), { ...post, body: { phone } });

export const verifyOtp = (body: { phone: string; code: string }) =>
  apiRequest("/api/auth/otp/verify", verifyResultSchema, { ...post, body });

export const logout = () => apiRequest("/api/auth/logout", z.object({ revoked: z.boolean() }), post);

export const patchMe = (body: MePatch) => apiRequest("/api/me", meSchema, { method: "PATCH", body });

/** The signed-in user; null = no session. */
export const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: async ({ signal }) => {
    try {
      return await apiRequest("/api/me", meSchema, { signal });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return null;
      throw error;
    }
  },
});
