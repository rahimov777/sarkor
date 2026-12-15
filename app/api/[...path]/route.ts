import type { NextRequest } from "next/server";
import { proxy } from "@/shared/api/server/proxy";

/** Marketplace endpoints through the allowlist in shared/api/server/proxy.ts. */
type Context = { params: Promise<{ path: string[] }> };

const handle = async (request: NextRequest, { params }: Context) =>
  proxy(request, (await params).path);

export { handle as GET, handle as POST, handle as PATCH, handle as DELETE };
