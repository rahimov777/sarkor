import type { NextRequest } from "next/server";
import { FE_ERROR } from "@/shared/api/error";
import { districtsSchema } from "@/shared/api/schemas";
import { callBackend } from "@/shared/api/server/backend";
import { fail, failFrom, languageOf, ok } from "@/shared/api/server/respond";

/** Public. No token is sent: the backend answers 401 here when it gets an invalid one. */
export async function GET(request: NextRequest) {
  const result = await callBackend("/districts", {
    method: "GET",
    acceptLanguage: languageOf(request),
  });
  if (result.status !== 200) return failFrom(result);
  const parsed = districtsSchema.safeParse(result.body);
  return parsed.success ? ok(parsed.data) : fail(502, FE_ERROR.invalidResponse);
}
