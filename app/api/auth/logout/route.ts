import type { NextRequest } from "next/server";
import { callBackend } from "@/shared/api/server/backend";
import { checkOrigin, languageOf, ok } from "@/shared/api/server/respond";
import { clearSession, latestRefreshToken } from "@/shared/api/server/session";
import { SESSION_COOKIE } from "@/shared/lib/session";

/** Always ends the session on this device, even when the backend can't be reached. */
export async function POST(request: NextRequest) {
  const denied = checkOrigin(request);
  if (denied) return denied;
  const refresh = request.cookies.get(SESSION_COOKIE)?.value;
  let revoked = false;
  if (refresh) {
    const result = await callBackend("/auth/logout", {
      method: "POST",
      body: { refresh: await latestRefreshToken(refresh) },
      acceptLanguage: languageOf(request),
    });
    revoked = result.status === 204;
  }
  const response = ok({ revoked });
  clearSession(response);
  return response;
}
