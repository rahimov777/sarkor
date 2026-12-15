import type { IconName } from "@/shared/ui/icons";

/** One status → colour role map for the whole app (§9.3). Names: messages/<locale>/common.json → status. */
export const STATUS_ROLE = {
  open: "info",
  active: "info",
  assigned: "primary",
  in_progress: "primary",
  picked_up: "primary",
  heading_to_pickup: "primary",
  heading_to_dropoff: "primary",
  done_awaiting_confirmation: "warning",
  pending_review: "warning",
  shortlisted: "warning",
  completed: "success",
  delivered: "success",
  approved: "success",
  invited: "success",
  cancelled: "neutral",
  expired: "neutral",
  closed: "neutral",
  not_selected: "neutral",
  withdrawn: "neutral",
  rejected: "danger",
  hidden: "danger",
  suspended: "danger",
  code_locked: "danger",
} as const;

export type Status = keyof typeof STATUS_ROLE;
export type StatusRole = (typeof STATUS_ROLE)[Status];

export const statusRole = (status: Status): StatusRole => STATUS_ROLE[status];

export const STATUS_ICON: Record<StatusRole, IconName> = {
  info: "circle-dot",
  primary: "play",
  warning: "hourglass",
  success: "check-circle",
  neutral: "minus-circle",
  danger: "x-circle",
};
