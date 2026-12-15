import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { OnboardingScreen } from "@/features/onboarding";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("onboarding");
  return { title: `${t("title")} · Sarkor` };
}

export default function ProviderOnboardingPage() {
  return <OnboardingScreen />;
}
