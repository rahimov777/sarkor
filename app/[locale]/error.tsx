"use client";

import { useTranslations } from "next-intl";
import { Button, ButtonLink } from "@/shared/ui/Button";
import { ErrorState } from "@/shared/ui/Feedback";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("common");
  return (
    <main className="mx-auto flex min-h-dvh max-w-[520px] flex-col p-4">
      <ErrorState
        icon="alert-circle"
        title={t("errorPage.title")}
        text={t("errorPage.text")}
        action={
          <Button icon="refresh-cw" onClick={reset}>
            {t("actions.retry")}
          </Button>
        }
        link={
          <ButtonLink href="/" variant="ghost">
            {t("notFound.home")}
          </ButtonLink>
        }
      />
    </main>
  );
}
