import { ApiError } from "@/shared/api/error";
import { getMockMode, MOCK_LATENCY_MS } from "./mode";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

type MockOptions<T> = {
  /** Result for ?mock=empty. Without it, "empty" behaves like "ok". */
  empty?: () => T;
  latencyMs?: number;
};

/**
 * Wraps a mock response so every feature's api.ts behaves like a network call:
 * ~400ms latency, and the dev switch can force loading / empty / error per request key.
 * No HTTP request is made.
 */
export async function mockRequest<T>(
  key: string,
  produce: () => T | Promise<T>,
  options: MockOptions<T> = {},
): Promise<T> {
  const mode = getMockMode(key);
  if (mode === "loading") return new Promise<T>(() => {});
  await wait(options.latencyMs ?? MOCK_LATENCY_MS);
  if (mode === "error") throw new ApiError("network_error", 503);
  if (mode === "empty" && options.empty) return options.empty();
  return structuredClone(await produce());
}
