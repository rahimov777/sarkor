"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { ApiError } from "@/shared/api/error";
import type { Offer, Task } from "@/shared/api/marketplace";
import { Button, ButtonLink } from "@/shared/ui/Button";
import { Banner } from "@/shared/ui/Feedback";
import { conversationsQuery, startConversation } from "./api";
import { chatEntryCandidate, matchConversation } from "./thread";

/**
 * The task page's way into the chat, for the customer and the selected executor of an ordinary
 * task after selection. It opens the conversation of the accepted offer, or starts it with
 * POST /conversations {response}. With several matches it says so instead of choosing.
 */
export function TaskChatEntry({
  task,
  role,
  accepted,
}: {
  task: Task;
  role: string;
  accepted: Offer | undefined;
}) {
  const t = useTranslations("chat");
  const candidate = chatEntryCandidate(task, role, accepted);
  const query = useQuery({ ...conversationsQuery(), enabled: candidate });

  if (!candidate || !accepted || query.isPending) return null;
  if (!query.data) {
    return (
      <Banner
        tone="warning"
        icon="alert-circle"
        action={
          <Button
            size="S"
            variant="secondary"
            icon="refresh-cw"
            loading={query.isRefetching}
            onClick={() => query.refetch()}
          >
            {t("retry")}
          </Button>
        }
      >
        {t("checkFailed")}
      </Banner>
    );
  }
  const match = matchConversation(query.data, task, accepted.id);
  if (match.state === "open") {
    return (
      <ButtonLink href={`/messages/${match.id}`} variant="secondary" icon="message-square" fullWidth>
        {t("openChat")}
      </ButtonLink>
    );
  }
  if (match.state === "duplicate") {
    return (
      <Banner tone="danger" title={t("duplicateTitle")}>
        {t("duplicateText")}
      </Banner>
    );
  }
  return <StartChat acceptedId={accepted.id} checking={query.isRefetching} recheck={query.refetch} />;
}

/**
 * Starts the conversation once. A refusal (4xx) is shown as such; any other failure may still
 * have created it, so the user is offered a fresh read of the list, never a second POST.
 */
function StartChat({
  acceptedId,
  checking,
  recheck,
}: {
  acceptedId: number;
  checking: boolean;
  recheck: () => unknown;
}) {
  const t = useTranslations("chat");
  const router = useRouter();
  const client = useQueryClient();
  const start = useMutation({
    mutationFn: () => startConversation(acceptedId),
    onSuccess: (conversation) => {
      void client.invalidateQueries({ queryKey: conversationsQuery().queryKey });
      router.push(`/messages/${conversation.id}`);
    },
  });
  const error = start.error;
  const refused = error instanceof ApiError && error.status >= 400 && error.status < 500;

  if (error && !refused) {
    return (
      <Banner
        tone="warning"
        icon="alert-circle"
        action={
          <Button size="S" variant="secondary" icon="refresh-cw" loading={checking} onClick={() => recheck()}>
            {t("checkAgain")}
          </Button>
        }
      >
        {t("startUnknown")}
      </Banner>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      {refused ? (
        <Banner tone="danger" icon="alert-circle">
          {t("startRefused")}
        </Banner>
      ) : (
        <p className="text-sm text-text-secondary">{t("notCreated")}</p>
      )}
      {!refused && (
        <Button
          variant="secondary"
          icon="message-square"
          fullWidth
          loading={start.isPending}
          onClick={() => start.mutate()}
        >
          {t("startChat")}
        </Button>
      )}
    </div>
  );
}
