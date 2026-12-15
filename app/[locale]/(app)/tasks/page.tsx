import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageLoading } from "@/features/auth";
import { FeedScreen } from "@/features/tasks/FeedScreen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("tasks.feed");
  return { title: `${t("title")} · Sarkor` };
}

export default function TasksPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <FeedScreen />
    </Suspense>
  );
}
