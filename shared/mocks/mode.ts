/**
 * Dev-only mock state switch (prompt §10).
 *
 *   ?mock=loading            every mock request on the page stays loading
 *   ?mock=error              every mock request fails
 *   ?mock=empty              every mock request returns its empty result
 *   ?mock=tasks.feed:error   only the request with that key fails (comma-separate several)
 *
 * Screens with several views add their own params later (e.g. the task page's viewer role).
 */
export const MOCK_MODES = ["ok", "loading", "empty", "error"] as const;
export type MockMode = (typeof MOCK_MODES)[number];

/** Simulated network latency. */
export const MOCK_LATENCY_MS = 400;

const isMode = (value: string): value is MockMode =>
  (MOCK_MODES as readonly string[]).includes(value);

/** Parses the `mock` param. Exported for tests and the dev page. */
export function parseMockParam(param: string | null | undefined, key: string): MockMode {
  if (!param) return "ok";
  let global: MockMode = "ok";
  for (const part of param.split(",")) {
    const [a, b] = part.trim().split(":");
    if (b === undefined) {
      if (isMode(a)) global = a;
    } else if (a === key && isMode(b)) {
      return b;
    }
  }
  return global;
}

/** Reads the mode for one request key at call time. Always "ok" on the server and in production. */
export function getMockMode(key: string): MockMode {
  if (process.env.NODE_ENV === "production" || typeof window === "undefined") return "ok";
  return parseMockParam(new URLSearchParams(window.location.search).get("mock"), key);
}
