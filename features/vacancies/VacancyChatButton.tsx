"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { conversationsQuery, startApplicationConversation } from "@/features/chat/api";
import { useRouter } from "@/i18n/navigation";
import { ApiError } from "@/shared/api/error";
import { Button, ButtonLink } from "@/shared/ui/Button";
import { Banner } from "@/shared/ui/Feedback";
import { isRefusal } from "./view";

/**
 * The chat of an invited application: opened if it is in the viewer's conversations, otherwise
 * started once with POST /conversations {application}. An unclear failure re-reads the list.
 */
export function VacancyChatButton({ applicationId }: { applicationId: number }) {
  const t = useTranslations("vacancies.chat");
  const router = useRouter();
  const client = useQueryClient();
  const list = useQuery(conversationsQuery());
  const start = useMutation({
    mutationFn: () => startApplicationConversation(applicationId),
    onSuccess: (c) => {
      void client.invalidateQueries({ queryKey: conversationsQuery().queryKey });
      router.push(`/messages/${c.id}`);
    },
    onError: () => void list.refetch(),
  });

  if (list.isPending) return null;
  const found = list.data?.find((c) => c.vacancy_application === applicationId);
  if (found) {
    return (
      <ButtonLink href={`/messages/${found.id}`} size="S" variant="secondary" icon="message-square">
        {t("open")}
      </ButtonLink>
    );
  }
  const status = start.error instanceof ApiError ? start.error.status : undefined;
  if (start.isError && isRefusal(status)) {
    return (
      <Banner tone="danger" icon="alert-circle">
        {t("refused")}
      </Banner>
    );
  }
  if (start.isError) {
    return (
      <Banner
        tone="warning"
        icon="alert-circle"
        action={
          <Button size="S" variant="secondary" icon="refresh-cw" loading={list.isFetching} onClick={() => list.refetch()}>
            {t("check")}
          </Button>
        }
      >
        {t("unknown")}
      </Banner>
    );
  }
  return (
    <Button size="S" variant="secondary" icon="message-square" loading={start.isPending} onClick={() => start.mutate()}>
      {t("start")}
    </Button>
  );
}
