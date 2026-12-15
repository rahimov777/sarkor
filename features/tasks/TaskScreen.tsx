"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState, type ReactNode } from "react";
import { RequireUser, useLogout, viewerOf } from "@/features/auth";
import { TaskChatEntry } from "@/features/chat/TaskChatEntry";
import { ReviewCard } from "./ReviewCard";
import { ApiError } from "@/shared/api/error";
import type { Offer, Task } from "@/shared/api/marketplace";
import { toAmount } from "@/shared/api/marketplace";
import type { Me } from "@/shared/api/schemas";
import type { AppLocale } from "@/i18n/routing";
import { AppLayout } from "@/shared/layout/Layouts";
import { AppBar } from "@/shared/layout/MobileBars";
import { PageContainer, TwoColumns } from "@/shared/layout/PageParts";
import { StickyActionBar } from "@/shared/layout/StickyActionBar";
import { cn } from "@/shared/lib/cn";
import { formatRelativeTime } from "@/shared/lib/format";
import { StatusBadge, TypeBadge } from "@/shared/ui/Badge";
import { Button, ButtonLink } from "@/shared/ui/Button";
import { cardClass, MyOfferCard, OfferCard } from "@/shared/ui/Cards";
import { ClampedText } from "@/shared/ui/ClampedText";
import { Avatar, FilterChip, KeyValueRow, Meta, Price } from "@/shared/ui/Display";
import { Banner, EmptyState, ErrorState, InlineError } from "@/shared/ui/Feedback";
import { Icon } from "@/shared/ui/icons";
import { ConfirmDialog } from "@/shared/ui/Sheet";
import { OfferCardSkeleton, SkeletonGroup, TaskCardSkeleton } from "@/shared/ui/Skeletons";
import { useToast } from "@/shared/ui/Toast";
import { TrustBadge } from "@/shared/ui/TrustBadge";
import { offersQuery, runTaskAction, taskQuery, uploadTaskPhoto, withdrawOffer } from "./api";
import { photoProblem } from "./newTask";
import { missingPhotos, rememberMissingPhotos } from "./photoNotice";
import { OfferSheet } from "./OfferSheet";
import {
  allowedActions,
  canWithdraw as offerWithdrawable,
  roleOf,
  seesExactAddress,
  type Role,
  type TaskAction,
} from "./rules";
import { SelectSheet } from "./SelectSheet";
import { cardType, ratingOf, taskBudget, taskWhen, trustLevelOf } from "./view";

/**
 * `/tasks/[id]` (M05 / D05). One page, three views decided only by the data:
 * owner (is_mine), assignee (the task's executor is me), everyone else (provider or customer).
 * Action rules are exactly the ones the backend team confirmed (rules.ts → allowedActions).
 */
export function TaskScreen({ id }: { id: number }) {
  return <RequireUser>{(me) => <TaskPage me={me} id={id} />}</RequireUser>;
}

/** The same pace as the cache's staleTime (QueryProvider): no new endpoint, just GET again. */
const OFFERS_REFRESH_MS = 30_000;

function TaskPage({ me, id }: { me: Me; id: number }) {
  const t = useTranslations("tasks.detail");
  const locale = useLocale() as AppLocale;
  const logout = useLogout();
  const viewer = viewerOf(me);
  const query = useQuery(taskQuery(locale, id));
  const task = query.data;
  const role = task ? roleOf(task, me) : null;
  const [offering, setOffering] = useState(false);

  const title =
    role === "owner" ? t("titleOwner") : role === "assignee" ? t("titleAssignee") : t("titleTask");
  const backHref = role === "owner" ? "/my/tasks" : role === "assignee" ? "/my/jobs" : "/tasks";

  // Offers: the owner gets every offer; an executor only their own (confirmed). A customer-only
  // visitor can't have one, so nothing is asked for.
  const offersEnabled = !!task && (role !== "visitor" || me.is_executor);
  // New offers reach the owner's open task on their own, quietly: the list keeps its data while
  // it refreshes, and polling stops in a hidden tab and once the task is no longer open.
  const watchOffers = role === "owner" && task?.status === "open";
  const offers = useQuery({
    ...offersQuery(locale, id),
    enabled: offersEnabled,
    refetchInterval: watchOffers ? OFFERS_REFRESH_MS : false,
    refetchIntervalInBackground: false,
  });
  const mine = role === "visitor" ? offers.data?.[0] : undefined;
  const canOffer =
    role === "visitor" && me.is_executor && task?.status === "open" && offers.isSuccess && !mine;

  let body: ReactNode;
  let action: ReactNode;
  if (query.isPending) {
    body = <TaskSkeleton />;
  } else if (!task) {
    body = <TaskError error={query.error} retrying={query.isRefetching} onRetry={() => query.refetch()} />;
  } else {
    const actionProps = { task, role: role!, canOffer: !!canOffer, onOffer: () => setOffering(true) };
    // Phones: only the main action (offer, start, complete) is sticky; cancel and no-show sit in
    // the page, so the bar stays one button tall and a destructive action is never one tap away.
    const kinds = allowedActions(task, role!);
    const sticky = canOffer || kinds.some((k) => isMainAction(k));
    body = (
      <TaskBody
        task={task}
        role={role!}
        me={me}
        offers={offers}
        mine={mine}
        actions={<TaskActions {...actionProps} />}
        inlineActions={<TaskActions {...actionProps} only="secondary" />}
      />
    );
    if (sticky) {
      action = (
        <StickyActionBar stacked aboveTabBar>
          <TaskActions {...actionProps} only="main" />
        </StickyActionBar>
      );
    }
  }

  return (
    <AppLayout
      viewer={viewer}
      active={
        role === "assignee" ? "myJobs" : role === "owner" ? "myTasks" : viewer.mode === "provider" ? "findTasks" : "tasks"
      }
      bar={<AppBar title={title} backHref={backHref} />}
      onLogout={() => logout.mutate()}
      action={action}
    >
      <PageContainer className="max-w-[1080px]">
        {/* Phones get the title from the app bar's h1; one h1 per screen size. */}
        <h1 className="hidden lg:block lg:text-h1-lg lg:font-semibold">{title}</h1>
        {body}
      </PageContainer>
      {task && canOffer && (
        <OfferSheet task={task} open={offering} onOpenChange={setOffering} />
      )}
    </AppLayout>
  );
}

function TaskSkeleton() {
  const tc = useTranslations("common");
  return (
    <div role="status" aria-label={tc("loading")} className="flex flex-col gap-3">
      <TaskCardSkeleton />
      <SkeletonGroup className="flex flex-col gap-3">
        <OfferCardSkeleton />
      </SkeletonGroup>
    </div>
  );
}

/** A server error is not the user's connection: each gets its own words. */
function useLoadErrorText() {
  const t = useTranslations("tasks.detail");
  const tf = useTranslations("tasks.feed");
  return (error: unknown) =>
    error instanceof ApiError && error.status >= 500 ? t("serverErrorText") : tf("errorText");
}

function TaskError({
  error,
  retrying,
  onRetry,
}: {
  error: unknown;
  retrying: boolean;
  onRetry: () => void;
}) {
  const t = useTranslations("tasks.detail");
  const tf = useTranslations("tasks.feed");
  const loadErrorText = useLoadErrorText();
  const status = error instanceof ApiError ? error.status : 0;
  if (status === 404) {
    return (
      <EmptyState
        icon="search"
        title={t("notFoundTitle")}
        text={t("notFoundText")}
        action={<ButtonLink href="/tasks">{t("toTasks")}</ButtonLink>}
      />
    );
  }
  if (status === 403) {
    return (
      <EmptyState
        icon="lock"
        title={t("noAccessTitle")}
        text={t("noAccessText")}
        action={<ButtonLink href="/dashboard">{t("toHome")}</ButtonLink>}
      />
    );
  }
  return (
    <ErrorState
      title={t("errorTitle")}
      text={loadErrorText(error)}
      action={
        <Button icon="refresh-cw" loading={retrying} onClick={onRetry}>
          {tf("retry")}
        </Button>
      }
    />
  );
}

type OffersState = UseQueryResult<Offer[]>;

function TaskBody({
  task,
  role,
  me,
  offers,
  mine,
  actions,
  inlineActions,
}: {
  task: Task;
  role: Role;
  me: Me;
  offers: OffersState;
  mine: Offer | undefined;
  /** Every action: the desktop aside. */
  actions: ReactNode;
  /** Phones: the actions that are not in the sticky bar. */
  inlineActions: ReactNode;
}) {
  const t = useTranslations("tasks.detail");
  const accepted = offers.data?.find((o) => o.status === "accepted");
  return (
    <TwoColumns
      asideLabel={t("titleTask")}
      aside={
        <>
          {role !== "owner" && <PersonCard label={t("customer")} user={task.customer} />}
          {role === "owner" && task.executor && (
            <PersonCard
              label={t("executor")}
              user={task.executor}
              price={accepted ? toAmount(accepted.price) : null}
            />
          )}
          {/* Opens the accepted offer's chat once it exists; ordinary tasks only (chat/thread.ts). */}
          <TaskChatEntry task={task} role={role} accepted={accepted} />
          <div className="hidden flex-col gap-2 empty:hidden lg:flex">{actions}</div>
        </>
      }
    >
      <StatusNote task={task} role={role} me={me} mine={mine} />
      {role === "owner" && <MissingPhotos task={task} />}
      {role !== "visitor" && <Timeline status={task.status} />}
      <TaskFacts task={task} role={role} />
      <div className="flex flex-col gap-2 empty:hidden lg:hidden">{inlineActions}</div>
      {role === "visitor" && mine && <MyOffer task={task} offer={mine} />}
      {role === "owner" && task.status === "open" && <OwnerOffers task={task} offers={offers} />}
      {role === "owner" && task.status === "completed" && task.executor && <ReviewCard task={task} meId={me.id} />}
    </TwoColumns>
  );
}

const MAX_TASK_PHOTOS = 5;

/**
 * The wizard couldn't upload some photos: the owner sees it here until they add photos again or
 * hide the notice (kept on this device, photoNotice.ts). Adding is offered while the task is open.
 */
function MissingPhotos({ task }: { task: Task }) {
  const t = useTranslations("tasks.detail");
  const tcreate = useTranslations("tasks.create");
  const locale = useLocale();
  const client = useQueryClient();
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  // Rendered only in the browser (after RequireUser has the user), so storage is readable here.
  const [count, setCount] = useState(() => missingPhotos(task.id));
  const [note, setNote] = useState<string | null>(null);
  const slots = Math.max(0, MAX_TASK_PHOTOS - task.photos.length);
  const add = useMutation({
    mutationFn: async (files: File[]) => {
      let failed = 0;
      for (const file of files) {
        try {
          await uploadTaskPhoto(task.id, file);
        } catch (error) {
          // An ended session goes to the shared 401 handling (login, then back to this task).
          if (error instanceof ApiError && error.status === 401) throw error;
          failed += 1;
        }
      }
      return failed;
    },
    onSuccess: (failed, files) => {
      const left = Math.max(0, count - (files.length - failed));
      setCount(left);
      rememberMissingPhotos(task.id, left);
      void client.invalidateQueries({ queryKey: taskQuery(locale, task.id).queryKey });
      if (failed) setNote(t("photosAddFailed", { count: failed }));
      else toast({ kind: "success", text: t("photosAdded") });
    },
  });
  if (count === 0) return null;
  const hide = () => {
    setCount(0);
    rememberMissingPhotos(task.id, 0);
  };
  return (
    <Banner
      tone="warning"
      title={t("photosMissingTitle")}
      action={
        <div className="flex flex-wrap gap-2">
          {task.status === "open" && slots > 0 && (
            <Button size="S" variant="secondary" icon="camera" loading={add.isPending} onClick={() => input.current?.click()}>
              {t("addPhotos")}
            </Button>
          )}
          <Button size="S" variant="ghost" disabled={add.isPending} onClick={hide}>
            {t("hideNotice")}
          </Button>
          <input
            ref={input}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              const files = [...(e.target.files ?? [])];
              e.target.value = "";
              const tooBig = files.filter((f) => photoProblem(f) === "tooBig").length;
              const notImage = files.some((f) => photoProblem(f) === "notImage");
              setNote(tooBig ? tcreate("photoTooBig", { count: tooBig }) : notImage ? tcreate("photoNotImage") : null);
              const ok = files.filter((f) => photoProblem(f) === null).slice(0, slots);
              if (ok.length) add.mutate(ok);
            }}
          />
        </div>
      }
    >
      {t("photosMissingText", { count })}
      {note && <span className="mt-1 block text-danger-strong">{note}</span>}
    </Banner>
  );
}

/** One banner at the top saying what this status means for this viewer. */
function StatusNote({ task, role, me, mine }: { task: Task; role: Role; me: Me; mine?: Offer }) {
  const t = useTranslations("tasks.detail");
  const name = task.executor?.name ?? "";
  if (task.status === "cancelled") {
    return (
      <Banner
        tone="neutral"
        action={
          role === "owner" ? (
            <ButtonLink href="/tasks/new" variant="secondary" size="S" icon="plus">
              {t("newTask")}
            </ButtonLink>
          ) : undefined
        }
      >
        {t("cancelled")}
      </Banner>
    );
  }
  if (task.status === "completed") return <Banner tone="success">{t("completed")}</Banner>;
  if (task.status === "closed") return <Banner tone="neutral">{t("closed")}</Banner>;
  if (role === "owner" && task.status === "assigned") {
    return <Banner tone="safety">{t("ownerAssigned", { name })}</Banner>;
  }
  if (role === "owner" && task.status === "in_progress") {
    return <Banner tone="info" icon="clock">{t("ownerProgress", { name })}</Banner>;
  }
  if (role === "assignee" && task.status === "assigned") {
    return (
      <Banner tone="success" title={t("selectedTitle")}>
        {t("selectedText")}
      </Banner>
    );
  }
  if (role === "assignee" && task.status === "in_progress") {
    return <Banner tone="info" icon="clock">{t("assigneeProgress")}</Banner>;
  }
  if (role === "visitor") {
    if (mine?.status === "no_show") return <Banner tone="warning">{t("noShowMine")}</Banner>;
    if (task.status !== "open" && !mine) {
      return <Banner tone="neutral">{t("closedForOffers")}</Banner>;
    }
    if (task.status === "open" && !me.is_executor) {
      return <Banner tone="info" icon="info">{t("executorsOnly")}</Banner>;
    }
  }
  return null;
}

const STEPS = ["open", "assigned", "in_progress", "completed"] as const;

/** Open → Assigned → In progress → Completed; not drawn for cancelled or closed tasks. */
function Timeline({ status }: { status: Task["status"] }) {
  const t = useTranslations("tasks.detail");
  const ts = useTranslations("common.status");
  const at = STEPS.indexOf(status as (typeof STEPS)[number]);
  if (at < 0) return null;
  return (
    <ol aria-label={t("progress")} className="grid grid-cols-4 gap-1">
      {STEPS.map((step, i) => (
        <li
          key={step}
          aria-current={i === at ? "step" : undefined}
          className={cn(
            "flex min-w-0 flex-col gap-1.5 text-[12px] leading-4 wrap-break-word sm:text-[13px]",
            i <= at ? "text-text-primary" : "text-text-secondary",
          )}
        >
          <span
            aria-hidden="true"
            className={cn("h-1 rounded-full", i <= at ? "bg-primary" : "bg-border")}
          />
          <span className={cn(i === at && "font-semibold")}>
            {ts(step)}
            {i === at && <span className="block font-normal text-primary-strong">{t("now")}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

function TaskFacts({ task, role }: { task: Task; role: Role }) {
  const t = useTranslations("tasks.detail");
  const tf = useTranslations("tasks.feed");
  const tcard = useTranslations("tasks.card");
  const tc = useTranslations("common.time");
  const locale = useLocale() as AppLocale;
  const when = taskWhen(task, { asap: tc("asap"), today: tf("today"), flexible: tc("flexible") });
  const budget = taskBudget(task);
  // The exact address reaches only the owner and the selected executor (confirmed). Whatever the
  // response holds, nobody else is shown one.
  const seesAddress = seesExactAddress(role);
  return (
    <article className={cardClass}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <TypeBadge type={cardType(task)} />
          <span className="text-sm text-text-secondary">{task.category.name}</span>
        </div>
        {task.status && role !== "visitor" ? (
          <StatusBadge status={task.status} />
        ) : (
          <span className="text-[13px] leading-6 text-text-secondary tabular-nums">
            {formatRelativeTime(task.created_at, locale)}
          </span>
        )}
      </div>
      <ClampedText text={task.description} />
      <div className="grid gap-3 sm:grid-cols-2">
        <KeyValueRow icon="wallet" label={t("budget")}>
          {budget === null ? tcard("providersPropose") : <Price amount={budget} size="S" />}
        </KeyValueRow>
        <KeyValueRow icon={when.flexible ? "calendar" : "clock"} label={t("when")}>
          {when.text}
        </KeyValueRow>
        <KeyValueRow icon="map-pin" label={t("district")}>
          {task.district.name}
        </KeyValueRow>
        <KeyValueRow icon="lock" label={t("address")}>
          {seesAddress ? (
            task.address?.trim() || <span className="text-text-secondary">{t("noAddress")}</span>
          ) : (
            <span className="text-text-secondary">{t("addressHidden")}</span>
          )}
        </KeyValueRow>
      </div>
      {task.photos.length > 0 && (
        <ul aria-label={t("photos")} className="flex gap-2 overflow-x-auto">
          {task.photos.map((p, i) => (
            <li key={p.id} className="shrink-0">
              <a href={p.image} target="_blank" rel="noopener noreferrer" className="block rounded-sm">
                {/* eslint-disable-next-line @next/next/no-img-element -- backend media host */}
                <img
                  src={p.image}
                  alt={t("photo", { n: i + 1 })}
                  className="size-24 rounded-sm border border-border object-cover"
                />
              </a>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-divider pt-2.5">
        {/* The owner's open task lists the offers right below, with their own count or empty state. */}
        {role === "owner" && task.status === "open" ? (
          <span />
        ) : (
          <Meta icon="message-square">{tcard("offers", { count: task.responses_count })}</Meta>
        )}
        <span className="text-[13px] text-text-secondary tabular-nums">{t("number", { id: task.id })}</span>
      </div>
    </article>
  );
}

/** Customer (for providers) or the selected executor (for the owner): what the task response holds. */
function PersonCard({
  label,
  user,
  price,
}: {
  label: string;
  user: Task["customer"];
  price?: number | null;
}) {
  const level = trustLevelOf(user.trust_level);
  return (
    <section className={cardClass} aria-label={label}>
      <h2 className="text-[13px] leading-4 text-text-secondary">{label}</h2>
      <div className="flex items-center gap-3">
        <Avatar name={user.name} size="L" />
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <b className="text-body font-semibold wrap-break-word">{user.name}</b>
          <TrustBadge level={level} userName={user.name} hit="down" showVerifiedLevel />
        </div>
        {price != null && <Price amount={price} />}
      </div>
    </section>
  );
}

/** Error text for a failed action: the backend refused (state changed) or the network failed. */
function useActionError() {
  const t = useTranslations("tasks.detail");
  return (error: unknown) =>
    error instanceof ApiError && error.status >= 400 && error.status < 500
      ? t("actionError")
      : t("networkError");
}

function useTaskUpdate(task: Task) {
  const client = useQueryClient();
  const locale = useLocale();
  return (next: Task) => {
    client.setQueryData(taskQuery(locale, task.id).queryKey, next);
    void client.invalidateQueries({ queryKey: ["tasks", "offers", locale, task.id] });
    void client.invalidateQueries({ queryKey: ["tasks", "feed"] });
  };
}

type ActionSpec = {
  action: TaskAction;
  label: string;
  variant: "primary" | "secondary" | "ghost" | "danger";
  icon?: "play" | "check-circle" | "x-circle" | "alert-triangle";
  confirm?: { title: string; text: string; confirmLabel: string; danger?: boolean };
  done?: string;
};

function useActionSpecs(task: Task, role: Role): ActionSpec[] {
  const t = useTranslations("tasks.detail");
  const cancel: ActionSpec = {
    action: "cancel",
    label: t("cancel"),
    variant: "ghost",
    icon: "x-circle",
    confirm: {
      title: t("cancelTitle"),
      text: t("cancelText"),
      confirmLabel: t("cancelConfirm"),
      danger: true,
    },
    done: t("cancelled"),
  };
  const complete = (label: string): ActionSpec => ({
    action: "complete",
    label,
    variant: "primary",
    icon: "check-circle",
    confirm: { title: t("doneTitle"), text: t("doneText"), confirmLabel: t("doneConfirm") },
    done: t("completed"),
  });
  const noShow: ActionSpec = {
    action: "no-show",
    label: t("noShow"),
    variant: "secondary",
    icon: "alert-triangle",
    confirm: { title: t("noShowTitle"), text: t("noShowText"), confirmLabel: t("noShow"), danger: true },
    done: t("noShowDone"),
  };
  const start: ActionSpec = {
    action: "start",
    label: t("start"),
    variant: "primary",
    icon: "play",
    done: t("started"),
  };
  const specs: Record<TaskAction, ActionSpec> = {
    start,
    complete: complete(role === "owner" ? t("confirmDone") : t("finish")),
    cancel,
    "no-show": noShow,
  };
  return allowedActions(task, role).map((action) => specs[action]);
}

/** Start and complete move the task forward; cancel and no-show are the secondary, riskier ones. */
const isMainAction = (action: TaskAction) => action === "start" || action === "complete";

function TaskActions({
  task,
  role,
  canOffer,
  onOffer,
  only,
}: {
  task: Task;
  role: Role;
  canOffer: boolean;
  onOffer: () => void;
  /** Phones split the actions between the sticky bar ("main") and the page ("secondary"). */
  only?: "main" | "secondary";
}) {
  const t = useTranslations("tasks.detail");
  const specs = useActionSpecs(task, role).filter(
    (spec) => !only || (only === "main") === isMainAction(spec.action),
  );
  const update = useTaskUpdate(task);
  const toast = useToast();
  const errorText = useActionError();
  const [asking, setAsking] = useState<ActionSpec | null>(null);
  const run = useMutation({
    mutationFn: (spec: ActionSpec) => runTaskAction(task.id, spec.action),
    onSuccess: (next, spec) => {
      setAsking(null);
      update(next);
      if (spec.done) toast({ kind: "success", text: spec.done });
    },
  });

  if (canOffer) {
    if (only === "secondary") return null;
    return (
      <Button size="L" fullWidth icon="send" onClick={onOffer}>
        {t("makeOffer")}
      </Button>
    );
  }
  if (!specs.length) return null;

  const start = (spec: ActionSpec) => {
    run.reset();
    if (spec.confirm) setAsking(spec);
    else run.mutate(spec);
  };
  const failed = run.isError && !asking;
  return (
    <div className="flex w-full flex-col gap-2">
      {failed && (
        <Banner
          tone="danger"
          action={
            <Button variant="secondary" size="S" icon="refresh-cw" onClick={() => window.location.reload()}>
              {t("refresh")}
            </Button>
          }
        >
          {errorText(run.error)}
        </Banner>
      )}
      {specs.map((spec) => (
        <Button
          key={spec.action}
          size="L"
          fullWidth
          variant={spec.variant}
          icon={spec.icon}
          loading={run.isPending && run.variables?.action === spec.action && !asking}
          disabled={run.isPending}
          onClick={() => start(spec)}
        >
          {spec.label}
        </Button>
      ))}
      {asking?.confirm && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && !run.isPending && setAsking(null)}
          title={asking.confirm.title}
          description={run.isError ? errorText(run.error) : asking.confirm.text}
          confirmLabel={asking.confirm.confirmLabel}
          danger={asking.confirm.danger}
          loading={run.isPending}
          onConfirm={() => run.mutate(asking)}
        />
      )}
    </div>
  );
}

/** The executor's own offer on someone else's task: withdraw while pending and the task is open. */
function MyOffer({ task, offer }: { task: Task; offer: Offer }) {
  const t = useTranslations("tasks.detail");
  const to = useTranslations("offers.card");
  const locale = useLocale() as AppLocale;
  const client = useQueryClient();
  const toast = useToast();
  const errorText = useActionError();
  const [asking, setAsking] = useState(false);
  const withdraw = useMutation({
    mutationFn: () => withdrawOffer(task.id, offer.id),
    onSuccess: () => {
      setAsking(false);
      void client.invalidateQueries({ queryKey: ["tasks", "offers", locale, task.id] });
      void client.invalidateQueries({ queryKey: taskQuery(locale, task.id).queryKey });
      toast({ kind: "success", text: t("withdrawn") });
    },
  });
  const pending = offer.status === "pending";
  const canWithdraw = offerWithdrawable(offer, task);
  const note =
    offer.status === "rejected" ? (
      <div>
        <StatusBadge status="not_selected" />
      </div>
    ) : pending ? (
      <p className="text-sm text-text-secondary">{t("myOfferNote")}</p>
    ) : null;
  return (
    <>
      <MyOfferCard
        sentAt={formatRelativeTime(offer.created_at, locale)}
        price={toAmount(offer.price) ?? 0}
        message={offer.comment ?? ""}
        note={note}
        actions={
          canWithdraw ? (
            <Button variant="ghost" icon="trash" onClick={() => { withdraw.reset(); setAsking(true); }}>
              {to("withdraw")}
            </Button>
          ) : undefined
        }
      />
      <ConfirmDialog
        open={asking}
        onOpenChange={(open) => !withdraw.isPending && setAsking(open)}
        title={t("withdrawTitle")}
        description={withdraw.isError ? errorText(withdraw.error) : t("withdrawText")}
        confirmLabel={to("withdraw")}
        danger
        loading={withdraw.isPending}
        onConfirm={() => withdraw.mutate()}
      />
    </>
  );
}

type Sort = "price" | "rating" | "trust";

const sorters: Record<Sort, (a: Offer, b: Offer) => number> = {
  price: (a, b) => Number(a.price) - Number(b.price),
  rating: (a, b) => (ratingOf(b.executor.rating) ?? 0) - (ratingOf(a.executor.rating) ?? 0),
  trust: (a, b) =>
    trustLevelOf(b.executor.trust_level) - trustLevelOf(a.executor.trust_level),
};

/** M05-owner-offers / M07: every offer, sortable on the client, Select opens the confirmation. */
function OwnerOffers({ task, offers }: { task: Task; offers: OffersState }) {
  const t = useTranslations("tasks.detail");
  const tf = useTranslations("tasks.feed");
  const to = useTranslations("offers.card");
  const [sort, setSort] = useState<Sort | null>(null);
  const [choosing, setChoosing] = useState<Offer | null>(null);
  // Only a refresh the owner asked for shows a spinner; the background ones stay invisible.
  const [refreshing, setRefreshing] = useState(false);
  const refresh = () => {
    setRefreshing(true);
    void offers.refetch().finally(() => setRefreshing(false));
  };
  const loadErrorText = useLoadErrorText();

  if (offers.isPending) {
    return (
      <SkeletonGroup className="flex flex-col gap-3">
        <OfferCardSkeleton />
        <OfferCardSkeleton />
      </SkeletonGroup>
    );
  }
  if (!offers.data) {
    return (
      <InlineError
        title={t("offersError")}
        text={loadErrorText(offers.error)}
        action={
          <Button variant="secondary" size="S" icon="refresh-cw" onClick={() => offers.refetch()}>
            {tf("retry")}
          </Button>
        }
      />
    );
  }
  const list = offers.data.filter((o) => o.status === "pending");
  if (list.length === 0) {
    return (
      <EmptyState
        icon="inbox"
        title={t("noOffersTitle")}
        text={t("noOffersText")}
        action={
          <Button variant="secondary" icon="refresh-cw" loading={refreshing} onClick={refresh}>
            {t("refresh")}
          </Button>
        }
      />
    );
  }
  const sorted = sort ? [...list].sort(sorters[sort]) : list;
  return (
    <section aria-labelledby="offers-title" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="offers-title" className="text-h2 font-semibold lg:text-h2-lg">
          {t("offersTitle")} <span className="text-text-secondary tabular-nums">{list.length}</span>
        </h2>
        <div role="group" aria-label={t("sort")} className="flex flex-wrap items-center gap-2">
          <Icon name="sliders-horizontal" size={16} className="text-text-secondary" />
          {(["price", "rating", "trust"] as const).map((key) => (
            <FilterChip key={key} selected={sort === key} onClick={() => setSort(sort === key ? null : key)}>
              {t(`sort${key[0].toUpperCase()}${key.slice(1)}` as "sortPrice")}
            </FilterChip>
          ))}
        </div>
      </div>
      <ul className="flex flex-col gap-3">
        {sorted.map((offer) => (
          <li key={offer.id}>
            <OfferCard
              provider={{
                name: offer.executor.name,
                avatar: offer.executor.photo ?? undefined,
                trust: trustLevelOf(offer.executor.trust_level),
                rating: ratingOf(offer.executor.rating),
                reviews: offer.executor.reviews_count ?? 0,
                jobs: offer.executor.completed_count,
              }}
              price={toAmount(offer.price) ?? 0}
              message={offer.comment ?? ""}
              menu={null}
              actions={
                <Button onClick={() => setChoosing(offer)}>{to("select")}</Button>
              }
            />
          </li>
        ))}
      </ul>
      <SelectSheet task={task} offer={choosing} onClose={() => setChoosing(null)} />
    </section>
  );
}
