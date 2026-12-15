/**
 * Chat rules that need no message order, free of React and path aliases so they can be tested
 * on their own. Message order, paging and `after` are not decided yet (Backend questions), so
 * nothing here reads, sorts or pages messages, and message ids never order anything.
 */

export type ChatSide = "customer" | "executor";

/** The confirmed fields of a Conversation that these rules read. */
export type ConversationLike = {
  id: number;
  task_id: number;
  task_response?: number | null;
  vacancy_application?: number | null;
  customer: number;
  executor: number;
  unread_count: number;
  updated_at: string;
};

type TaskUser = { id: number; name: string; trust_level: string };

/** The confirmed fields of a Task that these rules read. */
export type TaskLike = {
  id: number;
  type?: string;
  status?: string;
  customer: TaskUser;
  executor: TaskUser | null;
};

/**
 * Newest activity first, by `updated_at` (a confirmed timestamp). A date that doesn't parse goes
 * last; ties keep the backend's order.
 */
export function sortByActivity<T extends { updated_at: string }>(list: readonly T[]): T[] {
  const time = (c: T) => {
    const value = Date.parse(c.updated_at);
    return Number.isNaN(value) ? -Infinity : value;
  };
  return list
    .map((c, i) => ({ c, i, at: time(c) }))
    .sort((a, b) => (b.at === a.at ? a.i - b.i : b.at - a.at))
    .map((x) => x.c);
}

/** A vacancy-application chat has no task of its own here (Backend question: its task_id). */
export const isVacancyChat = (c: Pick<ConversationLike, "vacancy_application">) =>
  c.vacancy_application != null;

/** Task ids to look up for the rows, each once; vacancy chats ask for none. */
export function taskIdsOf(list: readonly ConversationLike[]): number[] {
  return [...new Set(list.filter((c) => !isVacancyChat(c)).map((c) => c.task_id))];
}

/** Which side the viewer is on; null when they are neither. */
export function mySide(c: Pick<ConversationLike, "customer" | "executor">, meId: number): ChatSide | null {
  if (c.customer === meId) return "customer";
  if (c.executor === meId) return "executor";
  return null;
}

/**
 * The other participant. Their name and trust come only from the task, and only when the task
 * names exactly the user the conversation names (after a no-show the task's executor can be
 * someone else, or nobody). Otherwise `user` is null and the screen shows a neutral role label.
 */
export function counterpart<U extends TaskUser>(
  c: Pick<ConversationLike, "customer" | "executor">,
  meId: number,
  task?: { customer: U; executor: U | null } | null,
): { side: ChatSide; user: U | null } | null {
  const mine = mySide(c, meId);
  if (!mine) return null;
  const side: ChatSide = mine === "customer" ? "executor" : "customer";
  const named = task ? task[side] : null;
  return { side, user: named && named.id === c[side] ? named : null };
}

/** Chat is in scope for ordinary tasks only. Delivery, and a missing type, are not (Batch 3B). */
export const chatTaskType = (type: string | undefined) => type === "urgent" || type === "one_off";

/** After selection: the task has an executor and is still in its selected stages. */
const CHAT_STATUSES = new Set(["assigned", "in_progress", "completed"]);

/**
 * Whether the task page asks about a chat at all: the customer or the selected executor of an
 * ordinary task, after selection, with the accepted offer in hand.
 */
export function chatEntryCandidate(
  task: Pick<TaskLike, "type" | "status" | "executor">,
  role: string,
  accepted: { id: number; status: string } | undefined,
): accepted is { id: number; status: string } {
  return (
    (role === "owner" || role === "assignee") &&
    chatTaskType(task.type) &&
    !!task.executor &&
    !!task.status &&
    CHAT_STATUSES.has(task.status) &&
    accepted?.status === "accepted"
  );
}

export type ChatMatch =
  | { state: "open"; id: number }
  | { state: "none" }
  | { state: "duplicate"; count: number };

/**
 * The conversation of an accepted offer. Both participants look it up the same way, so both
 * open the same one. Nothing is created here. More than one match is an error: no guessing.
 */
export function matchConversation(
  list: readonly ConversationLike[],
  task: Pick<TaskLike, "id">,
  acceptedId: number,
): ChatMatch {
  const found = list.filter(
    (c) => !isVacancyChat(c) && c.task_id === task.id && c.task_response === acceptedId,
  );
  if (found.length === 1) return { state: "open", id: found[0].id };
  if (found.length === 0) return { state: "none" };
  return { state: "duplicate", count: found.length };
}

/** Conversation screen states that need no messages. */
export type ConversationAccess =
  | { state: "loading" }
  | { state: "missing" }
  | { state: "vacancy" }
  | { state: "outOfScope" }
  | { state: "ready" };

/**
 * There's no detail endpoint: the conversation must be in the viewer's own list. A task chat whose
 * task says it's not an ordinary task (delivery) is out of scope. While the task is loading the
 * screen waits; if the task can't be read, the shell still shows, with neutral labels.
 */
export function conversationAccess(
  conversation: ConversationLike | undefined,
  listLoaded: boolean,
  task: { loading: boolean; data?: Pick<TaskLike, "type"> | null },
): ConversationAccess {
  if (!listLoaded) return { state: "loading" };
  if (!conversation) return { state: "missing" };
  // A vacancy chat (POST /conversations {application}, confirmed) has no task to check.
  if (isVacancyChat(conversation)) return { state: "ready" };
  if (task.loading) return { state: "loading" };
  if (task.data && !chatTaskType(task.data.type)) return { state: "outOfScope" };
  return { state: "ready" };
}

/** Asia/Dushanbe is UTC+5 all year (no daylight saving). */
const DUSHANBE_MS = 5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Calendar days between the time and now in Dushanbe: 0 today, 1 yesterday; null if unreadable. */
export function daysAgo(iso: string, now: number): number | null {
  const at = Date.parse(iso);
  if (Number.isNaN(at)) return null;
  const day = (ms: number) => Math.floor((ms + DUSHANBE_MS) / DAY_MS);
  return day(now) - day(at);
}

/** Whether this user has seen the safety banner of this conversation on this device. */
export const safetyKey = (userId: number, conversationId: number) =>
  `sarkor.chat.safety.${userId}.${conversationId}`;
