/**
 * Task rules confirmed by the backend team, free of React and path aliases so they can be tested
 * on their own. The UI never offers an action outside these rules.
 */

export type TaskStatus = "open" | "assigned" | "in_progress" | "completed" | "closed" | "cancelled";
export type TaskType = "urgent" | "one_off" | "delivery";
export type TaskAction = "start" | "complete" | "cancel" | "no-show";
export type Role = "owner" | "assignee" | "visitor";
export type TrustLevelValue = "newbie" | "profile_filled" | "verified" | "reliable" | "caution";

/** owner = is_mine; assignee = the task's executor is me; everyone else is a visitor. */
export function roleOf(
  task: { is_mine: boolean; executor: { id: number } | null },
  me: { id: number },
): Role {
  if (task.is_mine) return "owner";
  return task.executor?.id === me.id ? "assignee" : "visitor";
}

/**
 * Confirmed: start — selected executor, assigned; complete — customer or selected executor,
 * assigned or in_progress; cancel — customer, open or assigned; no-show — customer, assigned.
 * Narrowed to what the boards show: the assignee completes only after "Start" (M05-assignee).
 *
 * Start and complete are an ordinary task's own steps (urgent or one-off). Confirmed: a delivery
 * doesn't use start, and moves on with the pickup and handover codes instead of complete. A task
 * whose type is missing gets neither: it could be a delivery, and these are never guessed.
 */
export function allowedActions(task: { status?: TaskStatus; type?: TaskType }, role: Role): TaskAction[] {
  const ordinary = task.type === "urgent" || task.type === "one_off";
  const steps = (actions: TaskAction[]) =>
    ordinary ? actions : actions.filter((action) => action !== "start" && action !== "complete");
  if (role === "owner") {
    if (task.status === "open") return ["cancel"];
    if (task.status === "assigned") return steps(["complete", "no-show", "cancel"]);
    if (task.status === "in_progress") return steps(["complete"]);
  }
  if (role === "assignee") {
    if (task.status === "assigned") return steps(["start"]);
    if (task.status === "in_progress") return steps(["complete"]);
  }
  return [];
}

/** Confirmed: an executor may withdraw only a pending offer, only while the task is open. */
export const canWithdraw = (offer: { status: string }, task: { status?: TaskStatus }) =>
  offer.status === "pending" && task.status === "open";

/** The exact address reaches only the owner and the selected executor (confirmed privacy rule). */
export const seesExactAddress = (role: Role) => role !== "visitor";

/**
 * trust_level (confirmed: newbie, profile_filled, verified, reliable, caution) → badge level.
 * Level 0 draws no badge; "caution" has no badge on the boards, so it draws none either.
 */
export function trustLevelOf(value: TrustLevelValue): 0 | 1 | 2 | 3 {
  switch (value) {
    case "profile_filled":
      return 1;
    case "verified":
      return 2;
    case "reliable":
      return 3;
    default:
      return 0;
  }
}
