import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import type { AppLocale } from "@/i18n/routing";
import { LanguageSwitch } from "@/shared/layout/LanguageSwitch";
import {
  formatDate,
  formatDayMonth,
  formatMoney,
  formatPhone,
  formatRelativeTime,
  formatTime,
  formatWeekday,
} from "@/shared/lib/format";
import { MOCK_LATENCY_MS } from "@/shared/mocks";
import { Icon, iconNames } from "@/shared/ui/icons";
import { Logo } from "@/shared/ui/Logo";
import { Gallery } from "./Gallery";

/**
 * Dev-only component gallery for comparing against the artifact boards (00–09).
 * Returns 404 in production.
 */
export const metadata: Metadata = { title: "Sarkor · dev/ui", robots: { index: false } };

const TAJIK_TEST =
  "Ғ ғ Ӣ ӣ Қ қ Ӯ ӯ Ҳ ҳ Ҷ ҷ — Ҷои корӣ, қулфсоз, ҳамроҳӣ, ғамхорӣ; Задание выполнено — 1 250 сомонӣ";

/** Fixed clock so the page stays static (Cache Components) and the samples are stable. */
const NOW = new Date("2026-11-28T09:00:00Z"); // 14:00 in Dushanbe

const swatchGroups: { title: string; swatches: { token: string; className: string; dark?: boolean }[] }[] = [
  {
    title: "Brand",
    swatches: [
      { token: "primary", className: "bg-primary", dark: true },
      { token: "primary-hover", className: "bg-primary-hover", dark: true },
      { token: "primary-strong", className: "bg-primary-strong", dark: true },
      { token: "primary-subtle", className: "bg-primary-subtle" },
      { token: "on-primary", className: "bg-on-primary" },
    ],
  },
  {
    title: "Urgent",
    swatches: [
      { token: "accent-urgent", className: "bg-accent-urgent", dark: true },
      { token: "accent-urgent-strong", className: "bg-accent-urgent-strong", dark: true },
      { token: "accent-urgent-subtle", className: "bg-accent-urgent-subtle" },
    ],
  },
  {
    title: "Status",
    swatches: [
      { token: "success", className: "bg-success", dark: true },
      { token: "success-strong", className: "bg-success-strong", dark: true },
      { token: "success-subtle", className: "bg-success-subtle" },
      { token: "warning", className: "bg-warning", dark: true },
      { token: "warning-strong", className: "bg-warning-strong", dark: true },
      { token: "warning-subtle", className: "bg-warning-subtle" },
      { token: "danger", className: "bg-danger", dark: true },
      { token: "danger-strong", className: "bg-danger-strong", dark: true },
      { token: "danger-subtle", className: "bg-danger-subtle" },
      { token: "info", className: "bg-info", dark: true },
      { token: "info-strong", className: "bg-info-strong", dark: true },
      { token: "info-subtle", className: "bg-info-subtle" },
    ],
  },
  {
    title: "Surfaces, lines, text",
    swatches: [
      { token: "background", className: "bg-background" },
      { token: "surface", className: "bg-surface" },
      { token: "surface-alt", className: "bg-surface-alt" },
      { token: "border", className: "bg-border" },
      { token: "border-strong", className: "bg-border-strong", dark: true },
      { token: "divider", className: "bg-divider" },
      { token: "text-primary", className: "bg-text-primary", dark: true },
      { token: "text-secondary", className: "bg-text-secondary", dark: true },
      { token: "text-disabled", className: "bg-text-disabled", dark: true },
    ],
  },
  {
    title: "Trust",
    swatches: [
      { token: "trust-1", className: "bg-trust-1", dark: true },
      { token: "trust-1-subtle", className: "bg-trust-1-subtle" },
      { token: "trust-2", className: "bg-trust-2", dark: true },
      { token: "trust-2-subtle", className: "bg-trust-2-subtle" },
      { token: "trust-3", className: "bg-trust-3", dark: true },
    ],
  },
  {
    title: "Component colours from the boards",
    swatches: [
      { token: "danger-pressed", className: "bg-danger-pressed", dark: true },
      { token: "primary-pressed-subtle", className: "bg-primary-pressed-subtle" },
      { token: "rating", className: "bg-rating", dark: true },
      { token: "placeholder", className: "bg-placeholder" },
      { token: "placeholder-icon", className: "bg-placeholder-icon", dark: true },
      { token: "toast-success", className: "bg-toast-success" },
      { token: "toast-error", className: "bg-toast-error" },
      { token: "toast-info", className: "bg-toast-info" },
      { token: "toast-action", className: "bg-toast-action" },
      { token: "avatar-1", className: "bg-avatar-1" },
      { token: "avatar-2", className: "bg-avatar-2" },
      { token: "avatar-3", className: "bg-avatar-3" },
      { token: "scrim", className: "bg-scrim", dark: true },
      { token: "overlay-strong", className: "bg-overlay-strong", dark: true },
    ],
  },
];

const typeScale: { role: string; className: string; spec: string }[] = [
  { role: "Display", className: "text-display lg:text-display-lg font-semibold", spec: "28/36 · lg 40/48 · 600" },
  { role: "H1", className: "text-h1 lg:text-h1-lg font-semibold", spec: "24/32 · lg 28/36 · 600" },
  { role: "H2", className: "text-h2 lg:text-h2-lg font-semibold", spec: "20/28 · lg 22/30 · 600" },
  { role: "H3", className: "text-h3 lg:text-h3-lg font-semibold line-clamp-2", spec: "17/24 · lg 18/26 · 600 · 2 lines" },
  { role: "Body", className: "text-body", spec: "16/24 · 400" },
  { role: "Small", className: "text-sm", spec: "14/20 · 400" },
  { role: "Caption", className: "text-caption font-semibold", spec: "13/16 · 600" },
  { role: "Price", className: "text-price lg:text-price-lg font-semibold tabular-nums", spec: "18/24 · lg 20/28 · 600 · tabular" },
  { role: "Code", className: "text-code font-semibold tabular-nums tracking-[0.3em]", spec: "32/40 · 600 · tabular · 0.3em" },
];

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4">
      <h2 id={id} className="text-h2 font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default async function DevUiPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const locale = (await rootLocale()) as AppLocale;
  const minutesAgo = (m: number) => new Date(NOW.getTime() - m * 60_000);

  return (
    <main className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 py-6 sm:px-6 md:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <Logo />
        <LanguageSwitch />
      </header>
      <div className="flex flex-col gap-1">
        <h1 className="text-h1 lg:text-h1-lg font-semibold">dev/ui</h1>
        <p className="text-sm text-text-secondary">
          Foundations and every shared component and state. Locale: {locale}.
        </p>
      </div>

      <Section id="colours" title="01 · Colour tokens">
        {swatchGroups.map((group) => (
          <div key={group.title} className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">{group.title}</h3>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-2">
              {group.swatches.map((s) => (
                <li key={s.token} className="flex flex-col gap-1">
                  <span className={`h-12 rounded-sm border border-border ${s.className}`} />
                  <code className="text-caption text-text-secondary">{s.token}</code>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Section>

      <Section id="type" title="02 · Typography">
        <dl className="flex flex-col gap-3">
          {typeScale.map((row) => (
            <div key={row.role} className="flex flex-col gap-1 border-b border-divider pb-3 last:border-b-0">
              <dt className="text-caption font-semibold text-text-secondary">
                {row.role} · {row.spec}
              </dt>
              <dd className={row.className}>{row.role === "Code" ? "4827" : "Ҷои корӣ, қулфсоз — Задание"}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col gap-2 rounded-sm bg-surface-alt p-4">
          <p className="text-caption font-semibold text-text-secondary">Tajik test string · 400 / 600</p>
          <p className="text-body">{TAJIK_TEST}</p>
          <p className="text-body font-semibold">{TAJIK_TEST}</p>
        </div>
      </Section>

      <Section id="spacing" title="03 · Radius · elevation · focus">
        <div className="flex flex-wrap gap-4">
          <div className="flex h-20 w-32 items-center justify-center rounded-sm border border-border text-caption">radius-sm 8</div>
          <div className="flex h-20 w-32 items-center justify-center rounded-md border border-border text-caption">radius-md 12</div>
          <div className="flex h-20 w-32 items-center justify-center rounded-lg border border-border text-caption">radius-lg 20</div>
          <div className="flex h-20 w-32 items-center justify-center rounded-md border border-border text-caption">e0 border</div>
          <div className="flex h-20 w-32 items-center justify-center rounded-md bg-surface text-caption shadow-e1">e1</div>
          <div className="flex h-20 w-32 items-center justify-center rounded-md bg-surface text-caption shadow-e2">e2</div>
          <button type="button" className="h-11 rounded-md border border-border-strong bg-surface px-4 font-semibold">
            Tab here: focus ring
          </button>
        </div>
      </Section>

      <Section id="icons" title="04 · Icons (Lucide · stroke 1.75 · currentColor)">
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-2">
          {iconNames.map((name) => (
            <li key={name} className="flex flex-col items-center gap-2 rounded-sm border border-divider p-2 text-center">
              <span className="flex items-end gap-2 text-text-primary">
                <Icon name={name} size={24} />
                <Icon name={name} size={20} />
                <Icon name={name} size={16} />
              </span>
              <code className="text-xs break-all text-text-secondary">{name}</code>
            </li>
          ))}
          <li className="flex flex-col items-center gap-2 rounded-sm border border-divider p-2 text-center">
            <Icon name="star" size={20} filled />
            <code className="text-xs text-text-secondary">star (filled)</code>
          </li>
        </ul>
      </Section>

      <Section id="format" title="Formatters (§11.2)">
        <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-body sm:grid-cols-[max-content_1fr]">
          <dt className="text-text-secondary">Money</dt>
          <dd className="tabular-nums">{formatMoney(1250, locale)} · {formatMoney(35, locale)}</dd>
          <dt className="text-text-secondary">Date · time</dt>
          <dd className="tabular-nums">{formatDate(NOW)} · {formatTime(NOW)}</dd>
          <dt className="text-text-secondary">Weekday</dt>
          <dd className="tabular-nums">{formatWeekday(NOW, locale)}, {formatDayMonth(NOW)}</dd>
          <dt className="text-text-secondary">Phone</dt>
          <dd className="tabular-nums">{formatPhone("931234567")}</dd>
          <dt className="text-text-secondary">Relative</dt>
          <dd className="tabular-nums">
            {[0, 1, 12, 25, 60, 180, 300, 60 * 24 * 2, 60 * 24 * 5]
              .map((m) => formatRelativeTime(minutesAgo(m), locale, NOW))
              .join(" · ")}
          </dd>
        </dl>
      </Section>

      <Gallery />

      <Section id="mock" title="Mock state switch">
        <p className="text-sm text-text-secondary">
          Add <code>?mock=loading</code>, <code>?mock=empty</code> or <code>?mock=error</code> to any screen URL
          (or <code>?mock=key:mode</code> for one request). Latency: {MOCK_LATENCY_MS}ms. Dev only.
        </p>
      </Section>
    </main>
  );
}
