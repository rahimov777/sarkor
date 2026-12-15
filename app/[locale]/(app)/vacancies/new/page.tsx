import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { VacancyFormScreen } from "@/features/vacancies/VacancyFormScreen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("vacancies.form");
  return { title: `${t("newTitle")} · Sarkor` };
}

export default function NewVacancyPage() {
  return <VacancyFormScreen />;
}
