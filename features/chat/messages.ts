/**
 * Message rules that rest only on the contract, free of React so they can be tested on their own.
 *
 * - Display order comes from `created_at` (a timestamp), never from ids or the backend's list order,
 *   so it is right whichever way the pages run (C1/C2 stay open).
 * - The whole history is read by following `next` until it ends, so no page direction is assumed;
 *   a cap keeps a huge history from loading forever, and the screen says when it was reached.
 * - Polling asks for `after=<id>`: the contract defines it as "only messages newer than this id".
 *   The id given is that of the newest message shown, newest by `created_at`.
 */

export type MessageLike = {
  id: number;
  author: number;
  text?: string;
  photo?: string | null;
  is_masked: boolean;
  read_at: string | null;
  created_at: string;
};

/** History pages read on opening, at most. */
export const MAX_HISTORY_PAGES = 10;
export const PAGE_SIZE = 50;
/** New messages are asked for this often while the conversation is on screen. */
export const POLL_MS = 10_000;
/** The BFF's limit for a text message. */
export const TEXT_MAX = 2000;

const time = (iso: string) => {
  const at = Date.parse(iso);
  return Number.isNaN(at) ? Infinity : at;
};

/**
 * Known and new messages together, each id once (a newer copy replaces an older one, e.g. when
 * `read_at` changes), oldest first by `created_at`. Equal times keep the order they arrived in.
 */
export function mergeMessages<M extends MessageLike>(known: readonly M[], incoming: readonly M[]): M[] {
  const byId = new Map<number, { m: M; i: number }>();
  let i = 0;
  for (const m of known) byId.set(m.id, { m, i: i++ });
  for (const m of incoming) {
    const had = byId.get(m.id);
    byId.set(m.id, { m, i: had ? had.i : i++ });
  }
  return [...byId.values()]
    .sort((a, b) => {
      const d = time(a.m.created_at) - time(b.m.created_at);
      return d !== 0 && !Number.isNaN(d) ? d : a.i - b.i;
    })
    .map((x) => x.m);
}

/** The newest message by `created_at` (the last after merging); undefined when there are none. */
export const newestMessage = <M extends MessageLike>(sorted: readonly M[]): M | undefined =>
  sorted[sorted.length - 1];

/**
 * The id for polling with `after`. The contract defines it by id ("Only messages newer than this
 * id"), so this is the highest id loaded, not the newest by `created_at`: the two orders could
 * differ, and only the id one is what the backend compares. Undefined when there are none.
 */
export function pollAfterId(list: readonly MessageLike[]): number | undefined {
  let max: number | undefined;
  for (const m of list) if (max === undefined || m.id > max) max = m.id;
  return max;
}

/** Messages from the other side that the viewer hasn't read: the reason to call POST /read. */
export const hasUnreadFromOthers = (list: readonly MessageLike[], meId: number) =>
  list.some((m) => m.author !== meId && m.read_at === null);

/** A text that may be sent: not blank, within the limit. */
export function sendableText(text: string): string | null {
  const trimmed = text.trim();
  return trimmed && trimmed.length <= TEXT_MAX ? trimmed : null;
}

/**
 * What a failed send means. There is no idempotency key, so only a 4xx answer proves nothing was
 * stored: anything else may have been sent, and is never sent again on its own.
 */
export function sendFailure(status: number | null): "refused" | "unknown" {
  return status !== null && status >= 400 && status < 500 ? "refused" : "unknown";
}

/** Whether two messages fall on different calendar days in Dushanbe (UTC+5): a date line goes between. */
export function newDay(prev: MessageLike | undefined, next: MessageLike): boolean {
  if (!prev) return true;
  const day = (iso: string) => Math.floor((Date.parse(iso) + 5 * 3_600_000) / 86_400_000);
  return day(prev.created_at) !== day(next.created_at);
}
