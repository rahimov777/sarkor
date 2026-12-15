import type { NextRequest } from "next/server";
import { FE_ERROR } from "@/shared/api/error";
import { authTokensSchema, otpVerifySchema } from "@/shared/api/schemas";
import { callBackend } from "@/shared/api/server/backend";
import { fail, failFrom, languageOf, ok, readBody } from "@/shared/api/server/respond";
import { setSession } from "@/shared/api/server/session";

export async function POST(request: NextRequest) {
  const body = await readBody(request, otpVerifySchema);
  if (!body.ok) return body.response;
  const result = await callBackend("/auth/otp/verify", {
    method: "POST",
    body: body.data,
    acceptLanguage: languageOf(request),
  });
  // 201 = first login (user created), 200 = existing user.
  if (result.status !== 200 && result.status !== 201) return failFrom(result);
  const parsed = authTokensSchema.safeParse(result.body);
  if (!parsed.success) return fail(502, FE_ERROR.invalidResponse);
  const { access, refresh, is_new, user } = parsed.data;
  const response = ok({ is_new, user });
  setSession(response, { access, refresh });
  return response;
}
