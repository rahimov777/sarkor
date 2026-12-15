import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { VacanciesScreen } from "@/features/vacancies/VacanciesScreen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("vacancies");
  return { title: `${t("title")} · Sarkor` };
}

export default function VacanciesPage() {
  return <VacanciesScreen />;
}
