import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { MyTasksScreen } from "@/features/tasks/MyTasksScreen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common.nav.tabs");
  return { title: `${t("myJobs")} · Sarkor` };
}

export default function MyJobsPage() {
  return <MyTasksScreen kind="assigned" />;
}
