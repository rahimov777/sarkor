/**
 * Delivery rules from confirmed backend answers only, free of React so they can be tested alone.
 * Confirmed: pickup is done by the selected courier while the delivery is `assigned`; handover by
 * the same courier while it is `in_progress`. No other status value is assumed.
 */

export type CodeStep = "pickup" | "handover";

/** The code step open to the selected courier at this status, if any. */
export function codeStep(status: string): CodeStep | null {
  if (status === "assigned") return "pickup";
  if (status === "in_progress") return "handover";
  return null;
}

