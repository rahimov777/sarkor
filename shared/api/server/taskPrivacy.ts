/**
 * Task privacy at the BFF (defense in depth). Confirmed by the backend team: `address`, `latitude`
 * and `longitude` are returned only to the task's customer and its selected executor; everyone
 * else gets null, even on an open task. The BFF applies the same rule to every task it passes on,
 * so a backend mistake can't reach a non-participant.
 *
 * Participants come only from the backend's own task (customer.id, executor.id, both user ids,
 * confirmed) and the viewer's id from the backend's GET /me — never from the browser.
 * Kept free of server-only imports and path aliases so it can be tested on its own.
 */

type Participants = { customer: { id: number }; executor: { id: number } | null };

const PRIVATE_FIELDS = ["address", "latitude", "longitude"] as const;

/** The customer or the selected executor. `executor: null` (nobody selected yet) is nobody. */
export function isParticipant(task: Participants, viewerId: number): boolean {
  return task.customer.id === viewerId || (task.executor !== null && task.executor.id === viewerId);
}

/** Non-participants get null for the private fields, exactly what the backend itself sends them. */
export function scrubTask<T extends Participants>(task: T, viewerId: number): T {
  if (isParticipant(task, viewerId)) return task;
  const out: Record<string, unknown> = { ...task };
  for (const field of PRIVATE_FIELDS) out[field] = null;
  return out as T;
}

export function scrubTaskPage<T extends Participants, P extends { results: T[] }>(page: P, viewerId: number): P {
  return { ...page, results: page.results.map((task) => scrubTask(task, viewerId)) };
}
