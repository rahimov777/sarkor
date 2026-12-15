import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CreateDeliveryScreen } from "@/features/delivery/CreateDeliveryScreen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("delivery.create");
  return { title: `${t("title")} · Sarkor` };
}

export default function NewDeliveryPage() {
  return <CreateDeliveryScreen />;
}
