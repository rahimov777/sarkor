import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageLoading } from "@/features/auth";
import { MessagesScreen } from "@/features/chat/MessagesScreen";

type Params = Promise<{ id: string }>;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("chat");
  return { title: `${t("title")} · Sarkor` };
}

/** The id is request data: it is read inside the Suspense boundary (Cache Components). */
export default function ConversationPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <ConversationFromParams params={params} />
    </Suspense>
  );
}

async function ConversationFromParams({ params }: { params: Params }) {
  const { id } = await params;
  // Only plain ids reach the API (the BFF allowlist would refuse anything else anyway).
  if (!/^\d{1,12}$/.test(id)) notFound();
  return <MessagesScreen id={Number(id)} />;
}
