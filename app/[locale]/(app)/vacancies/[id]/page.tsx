import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageLoading } from "@/features/auth";
import { VacancyScreen } from "@/features/vacancies/VacancyScreen";

type Params = Promise<{ id: string }>;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("vacancies.detail");
  return { title: `${t("title")} · Sarkor` };
}

/** The id is request data: it is read inside the Suspense boundary (Cache Components). */
export default function VacancyPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <FromParams params={params} />
    </Suspense>
  );
}

async function FromParams({ params }: { params: Params }) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) notFound();
  return <VacancyScreen id={Number(id)} />;
}
