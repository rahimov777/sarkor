import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { MyVacanciesScreen } from "@/features/vacancies/MyVacanciesScreen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("vacancies.my");
  return { title: `${t("title")} · Sarkor` };
}

export default function MyVacanciesPage() {
  return <MyVacanciesScreen />;
}
