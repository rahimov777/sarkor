"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { RequireUser, useLogout, viewerOf } from "@/features/auth";
import { myListQuery } from "@/features/tasks/api";
import { MyTaskCard, type MyListKind } from "@/features/tasks/MyTasksScreen";
import type { AppLocale } from "@/i18n/routing";
import type { Task } from "@/shared/api/marketplace";
import type { Me } from "@/shared/api/schemas";
import { AppLayout } from "@/shared/layout/Layouts";
import { AppBar } from "@/shared/layout/MobileBars";
import { NotificationsBell } from "@/shared/layout/NotificationsBell";
import { PageContainer } from "@/shared/layout/PageParts";
import { Button, ButtonLink } from "@/shared/ui/Button";
import { Banner, InlineError } from "@/shared/ui/Feedback";
import { Icon, type IconName } from "@/shared/ui/icons";
import { TaskCardSkeleton } from "@/shared/ui/Skeletons";
import { TextLink } from "@/shared/ui/TextLink";

/**
 * `/dashboard` (board 11). Built only from confirmed lists: GET /tasks/my for a customer,
 * GET /tasks/assigned for an executor (first page, in the backend's order).
 */
export function DashboardScreen() {
  const t = useTranslations("common");
  const logout = useLogout();
  return (
    <RequireUser>
      {(me) => {
        const viewer = viewerOf(me);
        return (
          <AppLayout
            viewer={viewer}
            active="home"
            bar={<AppBar title={t("nav.tabs.home")} actions={<NotificationsBell />} />}
            onLogout={() => logout.mutate()}
          >
            <PageContainer className="max-w-[880px]">
              <h1 className="text-h1 font-semibold wrap-break-word lg:text-h1-lg">
                {t("dashboard.greeting", { name: me.name.trim() || viewer.name })}
              </h1>
              {viewer.mode === "provider" ? <ProviderHome me={me} /> : <CustomerHome />}
            </PageContainer>
          </AppLayout>
        );
      }}
    </RequireUser>
  );
}

/**
 * The page's one strong surface: a solid brand panel with the main action. A large faint icon
 * sits in the corner for depth; no gradients or motion.
 */
function CtaCard({ icon, title, text, action }: { icon: IconName; title: string; text: string; action: ReactNode }) {
  return (
    <section className="relative isolate flex flex-col gap-4 overflow-hidden rounded-[20px] bg-primary p-5 text-on-primary shadow-[0_8px_24px_-12px_rgba(18,90,72,0.55)] sm:flex-row sm:items-center sm:p-6">
      <Icon
        name={icon}
        size={40}
        className="pointer-events-none absolute -top-16 -right-14 -z-10 size-40 text-white/[0.07]"
      />
      <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-white/15 ring-1 ring-white/25">
        <Icon name={icon} size={24} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h2 className="text-h2 font-semibold wrap-break-word">{title}</h2>
        <p className="text-body text-white/85 wrap-break-word">{text}</p>
      </div>
      {action}
    </section>
  );
}

function CustomerHome() {
  const t = useTranslations("common.dashboard");
  const tc = useTranslations("common.nav");
  return (
    <>
      <CtaCard
        icon="plus"
        title={t("postTitle")}
        text={t("postText")}
        action={
          <ButtonLink href="/tasks/new" icon="plus" variant="secondary" size="L" className="border-transparent sm:shrink-0">
            {tc("post")}
          </ButtonLink>
        }
      />
      <TaskSections
        kind="my"
        sections={[
          { title: t("attentionTitle"), pick: (x) => x.status === "open" && x.responses_count > 0 },
          { title: t("activeTitle"), pick: (x) => x.status === "assigned" || x.status === "in_progress" },
        ]}
        allHref="/my/tasks"
        allLabel={tc("tabs.myTasks")}
      />
    </>
  );
}

function ProviderHome({ me }: { me: Me }) {
  const t = useTranslations("common.dashboard");
  const tc = useTranslations("common.nav");
  const percent = me.profile_completeness?.percent;
  return (
    <>
      {percent !== undefined && percent < 100 && (
        <Banner
          tone="info"
          icon="info"
          title={t("profileTitle", { percent })}
          action={
            <ButtonLink href="/onboarding/provider" size="S" variant="secondary">
              {t("profileAction")}
            </ButtonLink>
          }
        >
          {t("profileText")}
        </Banner>
      )}
      <CtaCard
        icon="search"
        title={t("findTitle")}
        text={t("findText")}
        action={
          <ButtonLink href="/tasks" icon="search" variant="secondary" size="L" className="border-transparent sm:shrink-0">
            {tc("tabs.findTasks")}
          </ButtonLink>
        }
      />
      <TaskSections
        kind="assigned"
        sections={[
          { title: t("jobsTitle"), pick: (x) => x.status === "assigned" || x.status === "in_progress" },
        ]}
        allHref="/my/jobs"
        allLabel={tc("tabs.myJobs")}
      />
    </>
  );
}

type Section = { title: string; pick: (task: Task) => boolean };

/** Sections of the first page of a "my" list; a section with nothing in it is left out. */
function TaskSections({
  kind,
  sections,
  allHref,
  allLabel,
}: {
  kind: MyListKind;
  sections: Section[];
  allHref: string;
  allLabel: string;
}) {
  const t = useTranslations("common.dashboard");
  const tf = useTranslations("tasks.feed");
  const tc = useTranslations("common");
  const locale = useLocale() as AppLocale;
  const list = useInfiniteQuery({ ...myListQuery(locale, kind), staleTime: 0 });

  if (list.isPending) {
    return (
      <div role="status" aria-label={tc("loading")} className="flex flex-col gap-3">
        <TaskCardSkeleton />
      </div>
    );
  }
  if (!list.data) {
    return (
      <InlineError
        title={t("widgetError")}
        text={tf("errorText")}
        action={
          <Button size="S" variant="secondary" icon="refresh-cw" loading={list.isRefetching} onClick={() => list.refetch()}>
            {tf("retry")}
          </Button>
        }
      />
    );
  }
  const tasks = list.data.pages[0]?.results ?? [];
  const filled = sections.map((s) => ({ ...s, tasks: tasks.filter(s.pick) })).filter((s) => s.tasks.length);
  return (
    <>
      {filled.map((s) => (
        <section key={s.title} className="flex flex-col gap-3">
          <h2 className="flex items-center gap-2 text-h2 font-semibold">
            {s.title}
            <span className="rounded-full bg-primary-subtle px-2.5 py-0.5 text-sm font-semibold text-primary-strong tabular-nums">
              {s.tasks.length}
            </span>
          </h2>
          <ul className="grid gap-3 lg:grid-cols-2">
            {s.tasks.map((task) => (
              <li key={task.id} className="flex">
                <MyTaskCard task={task} kind={kind} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      {filled.length === 0 && (
        <p className="text-body text-text-secondary">{kind === "my" ? t("nothingCustomer") : t("nothingProvider")}</p>
      )}
      {tasks.length > 0 && (
        <TextLink href={allHref} chevron standalone className="self-start">
          {allLabel}
        </TextLink>
      )}
    </>
  );
}
