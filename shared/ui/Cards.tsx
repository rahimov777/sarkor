import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/shared/lib/cn";
import { formatNumber } from "@/shared/lib/format";
import type { Status } from "@/shared/lib/status";
import { Badge, StatusBadge, TypeBadge, VerifiedIndicator, type TaskType } from "./Badge";
import { ClampedText } from "./ClampedText";
import { Avatar, Meta, Price, Rating, type AvatarTint } from "./Display";
import { Icon } from "./icons";
import { TrustBadge, type TrustLevel } from "./TrustBadge";

/*
 * TaskCard, OfferCard, UserMiniCard (board 07). Presentational only: every value is ready to show
 * and every action is a slot, so permissions are decided by the caller's data, never here.
 */
export const cardClass =
  "flex w-full min-w-0 flex-col gap-3 rounded-md border border-border bg-surface p-4";

const titleClass = "line-clamp-2 text-h3 lg:text-h3-lg font-semibold wrap-break-word";
const footerClass =
  "flex flex-wrap items-center justify-between gap-2 border-t border-divider pt-2.5 text-sm";

type TaskCardProps = {
  href: string;
  type: TaskType;
  title: string;
  /** null = "providers propose the price". */
  price: number | null;
  location: string;
  when: string;
  /** Flexible time uses the calendar icon. */
  flexible?: boolean;
  /** Feed: posted time, already formatted. */
  posted?: string;
  /** Owner and provider lists: status instead of the posted time. */
  status?: Status;
  footer: ReactNode;
};

/** The title is the only link in the card. */
export function TaskCard(p: TaskCardProps) {
  const t = useTranslations("tasks.card");
  return (
    <article className={cardClass}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TypeBadge type={p.type} />
        {p.status ? (
          <StatusBadge status={p.status} />
        ) : (
          <span className="text-[13px] leading-6 text-text-secondary tabular-nums">{p.posted}</span>
        )}
      </div>
      <h3>
        {/* The clamp sits inside the link: on the link it would clip the 44px touch area. */}
        <Link href={p.href} className="hit-44 block rounded-[4px] text-text-primary">
          <span className={titleClass}>{p.title}</span>
        </Link>
      </h3>
      {p.price === null ? (
        <span className="text-body font-semibold">{t("providersPropose")}</span>
      ) : (
        <Price amount={p.price} />
      )}
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <Meta icon="map-pin">{p.location}</Meta>
        <Meta icon={p.flexible ? "calendar" : "clock"}>{p.when}</Meta>
      </div>
      <div className={footerClass}>{p.footer}</div>
    </article>
  );
}

/** Feed footer: offer count, plus the action or "you offered" in provider mode. */
export function TaskCardFeedFooter({
  offers,
  myOffer,
  action,
}: {
  offers: number;
  myOffer?: number;
  action?: ReactNode;
}) {
  const t = useTranslations("tasks.card");
  return (
    <>
      <Meta icon="message-square">{t("offers", { count: offers })}</Meta>
      {myOffer !== undefined ? (
        <span className="inline-flex items-center gap-1 text-[14px] leading-6 font-semibold text-primary-strong">
          <Icon name="check-circle" size={16} className="text-primary" />
          {t("yourOffer", { amount: formatNumber(myOffer) })}
        </span>
      ) : (
        action
      )}
    </>
  );
}

/** Owner list footer: the selected provider. */
export function TaskCardOwnerFooter(p: { name: string; tint?: AvatarTint; trust: TrustLevel }) {
  return (
    <>
      <Avatar name={p.name} size="S" tint={p.tint} />
      <span className="min-w-0 flex-1 text-[14px] leading-6">{p.name}</span>
      <TrustBadge level={p.trust} userName={p.name} />
    </>
  );
}

/** Provider list footer: my price. */
export function TaskCardProviderFooter({ amount }: { amount: number }) {
  const t = useTranslations("tasks.card");
  return (
    <>
      <span className="text-[14px] leading-6 text-text-secondary">{t("myOffer")}</span>
      <Price amount={amount} size="S" />
    </>
  );
}

type OfferCardProps = {
  variant?: "default" | "selected" | "not-selected";
  provider: {
    name: string;
    /** Public profile. Without one the name is plain text. */
    href?: string;
    avatar?: string;
    tint?: AvatarTint;
    trust: TrustLevel;
    /** Left out when the provider has no rating yet. */
    rating?: number;
    reviews: number;
    /** Board 07 counts jobs in the task's category; the API sends only the total (`jobs`). */
    jobsInCategory?: number;
    jobs?: number;
  };
  price: number;
  /** Not in the API yet: left out when unknown. */
  availability?: string;
  message: string;
  /** ⋮ menu (Report on every offer, §14). */
  menu: ReactNode;
  /** Default: [Profile, Select]. Selected: the message button. */
  actions?: ReactNode;
};

export function OfferCard({
  variant = "default",
  provider: p,
  price,
  availability,
  message,
  menu,
  actions,
}: OfferCardProps) {
  const t = useTranslations("offers.card");
  return (
    <article
      className={cn(
        "flex w-full min-w-0 flex-col gap-3 rounded-md",
        variant === "selected"
          ? "border-2 border-primary bg-surface p-[15px]"
          : "border border-border p-4",
        variant === "default" && "bg-surface",
        variant === "not-selected" && "bg-surface-alt",
      )}
    >
      <div className="flex items-start gap-3">
        <Avatar name={p.name} src={p.avatar} tint={p.tint} size="L" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex justify-between gap-2">
            {p.href ? (
              <Link
                href={p.href}
                className="hit-44-up min-w-0 self-start rounded-[4px] text-h3 font-semibold text-text-primary wrap-break-word"
              >
                {p.name}
              </Link>
            ) : (
              <b className="min-w-0 self-start text-h3 font-semibold wrap-break-word">{p.name}</b>
            )}
            {menu}
          </div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <TrustBadge level={p.trust} userName={p.name} hit="down" showVerifiedLevel />
            {p.rating !== undefined && <Rating value={p.rating} reviews={p.reviews} />}
          </div>
          {p.jobsInCategory !== undefined ? (
            <span className="text-sm text-text-secondary tabular-nums">
              {t("jobsInCategory", { count: p.jobsInCategory })}
            </span>
          ) : (
            p.jobs !== undefined && (
              <span className="text-sm text-text-secondary tabular-nums">
                {t("jobsDone", { count: p.jobs })}
              </span>
            )
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <Price amount={price} size="L" />
        {availability && <Meta icon="clock">{availability}</Meta>}
      </div>
      {message && <ClampedText text={message} />}
      {variant === "default" && actions && (
        <div className="flex gap-2 *:min-w-0 *:flex-1">{actions}</div>
      )}
      {variant === "selected" && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone="success" icon="check-circle">
            {t("selected")}
          </Badge>
          {actions}
        </div>
      )}
      {variant === "not-selected" && (
        <div>
          <StatusBadge status="not_selected" />
        </div>
      )}
    </article>
  );
}

type MyOfferCardProps = {
  sentAt: string;
  price: number;
  availability?: string;
  message: string;
  /** A note or status under the message (e.g. "not selected"). */
  note?: ReactNode;
  /** Edit and Withdraw, shown only when the data allows them. */
  actions?: ReactNode;
};

/** No status badge: the pending-offer colour is an open question (kept as designed). */
export function MyOfferCard({
  sentAt,
  price,
  availability,
  message,
  note,
  actions,
}: MyOfferCardProps) {
  const t = useTranslations("offers.card");
  return (
    <article className={cardClass}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[17px] leading-6 font-semibold">{t("mine")}</h3>
        <span className="text-[13px] leading-6 text-text-secondary tabular-nums">{sentAt}</span>
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <Price amount={price} size="L" />
        {availability && <Meta icon="clock">{availability}</Meta>}
      </div>
      {message && <ClampedText text={message} />}
      {note}
      {actions && <div className="flex gap-2 *:min-w-0 *:flex-1">{actions}</div>}
    </article>
  );
}

type UserMiniCardProps = {
  name: string;
  tint?: AvatarTint;
  avatar?: string;
  rating: number;
  reviews: number;
  trust: TrustLevel;
  /** Compact: a single link row with a chevron. */
  href?: string;
  /** Full: «Аъзо аз марти 2025», already formatted. */
  memberSince?: string;
  phoneVerified?: boolean;
};

export function UserMiniCard(p: UserMiniCardProps) {
  const full = p.memberSince !== undefined;
  const name =
    p.href !== undefined ? (
      <Link
        href={p.href}
        className={cn(
          "rounded-[4px] text-body font-semibold text-text-primary wrap-break-word",
          full && "hit-44-up",
          !full && "after:absolute after:inset-0 after:rounded-md",
        )}
      >
        {p.name}
      </Link>
    ) : (
      <b className="text-body font-semibold wrap-break-word">{p.name}</b>
    );
  return (
    <article className={cn(cardClass, "relative")}>
      <div className="flex items-center gap-3">
        <Avatar name={p.name} src={p.avatar} tint={p.tint} size={full ? "L" : "M"} />
        <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
          {name}
          <div className="flex flex-wrap items-center gap-2">
            <Rating value={p.rating} reviews={p.reviews} short />
            {full && <TrustBadge level={p.trust} userName={p.name} hit="down" />}
          </div>
        </div>
        {!full && <Icon name="chevron-right" className="text-text-secondary" />}
      </div>
      {full && (
        <div className="flex flex-col items-start gap-1">
          <Meta icon="calendar">{p.memberSince}</Meta>
          {p.phoneVerified && <VerifiedIndicator />}
        </div>
      )}
    </article>
  );
}
