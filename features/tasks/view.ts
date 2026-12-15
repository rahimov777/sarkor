import type { Task } from "@/shared/api/marketplace";
import { toAmount } from "@/shared/api/marketplace";
import { formatDayMonth, formatTime } from "@/shared/lib/format";
import type { TaskType as CardType } from "@/shared/ui/Badge";

/** The API's "one_off" is the design's "one_time". A task without a type is shown as one-time. */
export function cardType(task: Pick<Task, "type">): CardType {
  if (task.type === "urgent") return "urgent";
  if (task.type === "delivery") return "delivery";
  return "one_time";
}

/** null = the customer left the price to the providers' offers. */
export const taskBudget = (task: Pick<Task, "budget">) => toAmount(task.budget);

type WhenLabels = { asap: string; today: string; flexible: string };

/** Timing as the cards show it. Without timing, nothing is guessed: "flexible". */
export function taskWhen(task: Pick<Task, "timing" | "scheduled_at">, labels: WhenLabels) {
  if (task.timing === "urgent") return { text: labels.asap, flexible: false };
  if (task.timing === "today") return { text: labels.today, flexible: false };
  if (task.timing === "scheduled" && task.scheduled_at) {
    return {
      text: `${formatDayMonth(task.scheduled_at)}, ${formatTime(task.scheduled_at)}`,
      flexible: false,
    };
  }
  return { text: labels.flexible, flexible: true };
}

export { trustLevelOf } from "./rules";

/** "4.50" → 4.5; null or missing = no rating yet. */
export const ratingOf = (value: string | null | undefined) => toAmount(value) ?? undefined;
