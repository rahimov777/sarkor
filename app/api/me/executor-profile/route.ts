import type { NextRequest } from "next/server";
import { FE_ERROR } from "@/shared/api/error";
import { executorProfileSchema } from "@/shared/api/schemas";
import { fail, failFrom, ok } from "@/shared/api/server/respond";
import { withSession } from "@/shared/api/server/session";

/** The signed-in user's own provider profile. */
export async function GET(request: NextRequest) {
  return withSession(request, "/me/executor-profile", { method: "GET" }, (result) => {
    if (result.status !== 200) return failFrom(result);
    const parsed = executorProfileSchema.safeParse(result.body);
    return parsed.success ? ok(parsed.data) : fail(502, FE_ERROR.invalidResponse);
  });
}
