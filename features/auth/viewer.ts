import type { Me } from "@/shared/api/schemas";
import type { Viewer } from "@/shared/layout/nav";
import { formatPhone } from "@/shared/lib/format";

/** Unread counters stay 0 until chat and notifications are integrated. */
export const viewerOf = (me: Me): Extract<Viewer, { kind: "user" }> => ({
  kind: "user",
  mode: me.is_executor && !me.is_customer ? "provider" : "customer",
  name: me.name.trim() || formatPhone(me.phone),
  unreadMessages: 0,
  unreadNotifications: 0,
});
