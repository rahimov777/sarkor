import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CreateTaskScreen } from "@/features/tasks/CreateTaskScreen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("tasks.create");
  return { title: `${t("pageTitle")} · Sarkor` };
}

export default function NewTaskPage() {
  return <CreateTaskScreen />;
}
