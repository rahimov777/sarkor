"use client";

import { useQuery } from "@tanstack/react-query";
import { NotificationsLink } from "./MobileBars";
import { unreadNotificationsQuery } from "./useUnread";

/** The bell for a phone AppBar, with the unread count read from the backend. */
export function NotificationsBell() {
  const unread = useQuery(unreadNotificationsQuery());
  return <NotificationsLink count={unread.data ?? 0} />;
}
