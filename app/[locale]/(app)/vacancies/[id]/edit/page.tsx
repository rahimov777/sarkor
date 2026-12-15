import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageLoading } from "@/features/auth";
import { VacancyFormScreen } from "@/features/vacancies/VacancyFormScreen";

type Params = Promise<{ id: string }>;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("vacancies.form");
  return { title: `${t("editTitle")} · Sarkor` };
}

/** The id is request data: it is read inside the Suspense boundary (Cache Components). */
export default function EditVacancyPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <FromParams params={params} />
    </Suspense>
  );
}

async function FromParams({ params }: { params: Params }) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) notFound();
  return <VacancyFormScreen id={Number(id)} />;
}
