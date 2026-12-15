import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { NotificationsScreen } from "@/features/notifications/NotificationsScreen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("notifications");
  return { title: `${t("title")} · Sarkor` };
}

export default function NotificationsPage() {
  return <NotificationsScreen />;
}
