import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ProfileScreen } from "@/features/profile/ProfileScreen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common.nav.tabs");
  return { title: `${t("profile")} · Sarkor` };
}

export default function ProfilePage() {
  return <ProfileScreen />;
}
