import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { LoginScreen, PageLoading } from "@/features/auth";


export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.phone");
  return { title: `${t("title")} · Sarkor` };
}

export default function LoginPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <LoginScreen />
    </Suspense>
  );
}
