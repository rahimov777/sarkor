import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { MessagesScreen } from "@/features/chat/MessagesScreen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("chat");
  return { title: `${t("title")} · Sarkor` };
}

export default function MessagesPage() {
  return <MessagesScreen />;
}
