import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageLoading } from "@/features/auth";
import { DeliveryScreen } from "@/features/delivery/DeliveryScreen";

type Params = Promise<{ id: string }>;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("delivery.detail");
  return { title: `${t("title")} · Sarkor` };
}

/** The id is request data: it is read inside the Suspense boundary (Cache Components). */
export default function DeliveryPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <DeliveryFromParams params={params} />
    </Suspense>
  );
}

async function DeliveryFromParams({ params }: { params: Params }) {
  const { id } = await params;
  // Only plain ids reach the API (the BFF allowlist would refuse anything else anyway).
  if (!/^\d{1,12}$/.test(id)) notFound();
  return <DeliveryScreen id={Number(id)} />;
}
