import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { MyTasksScreen } from "@/features/tasks/MyTasksScreen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common.nav.tabs");
  return { title: `${t("myTasks")} · Sarkor` };
}

export default function MyTasksPage() {
  return <MyTasksScreen kind="my" />;
}
