import type { NextRequest } from "next/server";
import { FE_ERROR } from "@/shared/api/error";
import { mePatchSchema, meSchema } from "@/shared/api/schemas";
import type { BackendResult } from "@/shared/api/server/backend";
import { fail, failFrom, ok, readBody } from "@/shared/api/server/respond";
import { withSession } from "@/shared/api/server/session";

function respond(result: BackendResult) {
  if (result.status !== 200) return failFrom(result);
  const parsed = meSchema.safeParse(result.body);
  return parsed.success ? ok(parsed.data) : fail(502, FE_ERROR.invalidResponse);
}

export async function GET(request: NextRequest) {
  return withSession(request, "/me", { method: "GET" }, respond);
}

export async function PATCH(request: NextRequest) {
  const body = await readBody(request, mePatchSchema);
  if (!body.ok) return body.response;
  return withSession(request, "/me", { method: "PATCH", body: body.data }, respond);
}
