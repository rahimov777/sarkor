import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { DashboardScreen } from "@/features/dashboard/DashboardScreen";


export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common.nav.tabs");
  return { title: `${t("home")} · Sarkor` };
}

export default function DashboardPage() {
  return <DashboardScreen />;
}
