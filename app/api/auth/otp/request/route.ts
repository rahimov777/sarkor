import type { NextRequest } from "next/server";
import { FE_ERROR } from "@/shared/api/error";
import { otpRequestResponseSchema, otpRequestSchema } from "@/shared/api/schemas";
import { callBackend } from "@/shared/api/server/backend";
import { fail, failFrom, languageOf, ok, readBody } from "@/shared/api/server/respond";

export async function POST(request: NextRequest) {
  const body = await readBody(request, otpRequestSchema);
  if (!body.ok) return body.response;
  const result = await callBackend("/auth/otp/request", {
    method: "POST",
    body: body.data,
    acceptLanguage: languageOf(request),
  });
  if (result.status !== 200) return failFrom(result);
  // Only the fact that it worked: `detail` is free text that the browser doesn't need.
  return otpRequestResponseSchema.safeParse(result.body).success
    ? ok({ sent: true })
    : fail(502, FE_ERROR.invalidResponse);
}
