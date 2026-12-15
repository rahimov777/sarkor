import { useTranslations } from "next-intl";
import { ButtonLink } from "@/shared/ui/Button";
import { ErrorState } from "@/shared/ui/Feedback";

export default function NotFound() {
  const t = useTranslations("common.notFound");
  return (
    <main className="mx-auto flex min-h-dvh max-w-[520px] flex-col p-4">
      <ErrorState
        icon="search"
        title={t("title")}
        text={t("text")}
        action={<ButtonLink href="/">{t("home")}</ButtonLink>}
      />
    </main>
  );
}
