"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { toAmount, type Vacancy } from "@/shared/api/marketplace";
import { formatDate } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/Badge";
import { cardClass } from "@/shared/ui/Cards";
import { Meta, Price } from "@/shared/ui/Display";
import { vacancyName } from "./view";

type Props = {
  vacancy: Vacancy;
  templates: readonly { id: number; name: string }[] | undefined;
  /** The employer's own list: the application count instead of the employer's name. */
  own?: boolean;
};

/** One vacancy in a list; the whole card opens it. */
export function VacancyCard({ vacancy, templates, own }: Props) {
  const t = useTranslations("vacancies");
  const salary = toAmount(vacancy.salary);
  return (
    <Link
      href={`/vacancies/${vacancy.id}`}
      className={`${cardClass} focus-ring transition-colors hover:border-border-strong`}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone="info" icon="briefcase">
          {t(`scheduleOptions.${vacancy.schedule}`)}
        </Badge>
        {vacancy.status === "closed" && (
          <Badge tone="neutral" icon="x">
            {t("status.closed")}
          </Badge>
        )}
      </div>
      <h2 className="line-clamp-2 text-h3 font-semibold wrap-break-word lg:text-h3-lg">
        {vacancyName(vacancy, templates) ?? t("untitled")}
      </h2>
      {salary !== null ? (
        <Price amount={salary} />
      ) : (
        <span className="text-sm text-text-secondary">{t("salaryOpen")}</span>
      )}
      <div className="flex flex-col gap-1.5">
        <Meta icon="map-pin">{vacancy.district.name}</Meta>
        {own ? (
          <Meta icon="user">{t("applications", { count: vacancy.applications_count })}</Meta>
        ) : (
          <Meta icon="briefcase">{vacancy.employer_name}</Meta>
        )}
        <Meta icon="calendar">{t("expires", { date: formatDate(vacancy.expires_at) })}</Meta>
      </div>
    </Link>
  );
}
