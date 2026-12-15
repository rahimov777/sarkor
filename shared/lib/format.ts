import type { AppLocale } from "@/i18n/routing";

/**
 * Formatters for design requirements §11.2 and plan §9.7.
 * Explicit rules, not Intl: `Intl` has no Tajik data on many devices
 * (in Node, Intl.PluralRules("tg") silently falls back to ru-RU).
 *
 * Non-breaking spaces (U+00A0) keep "1 250 сомонӣ" and "+992 93 …" on one line;
 * they render the same as the spaces on the boards.
 */
const NBSP = " ";

/** Asia/Dushanbe is UTC+5 all year (no daylight saving since 1991). */
const DUSHANBE_OFFSET_MS = 5 * 60 * 60 * 1000;

type DateInput = Date | string | number;

function toDushanbe(input: DateInput): Date {
  const date = input instanceof Date ? input : new Date(input);
  // Shift so the UTC getters return Dushanbe wall-clock values.
  return new Date(date.getTime() + DUSHANBE_OFFSET_MS);
}

const pad2 = (n: number) => String(n).padStart(2, "0");

/** 1250 → "1 250" (space as the thousands separator). */
export function formatNumber(value: number): string {
  const sign = value < 0 ? "-" : "";
  const digits = String(Math.trunc(Math.abs(value)));
  return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}

const CURRENCY: Record<AppLocale, string> = { tg: "сомонӣ", ru: "сомони" };

export function currencyLabel(locale: AppLocale): string {
  return CURRENCY[locale];
}

/** 1250 → "1 250 сомонӣ" (TG) / "1 250 сомони" (RU). Amounts are whole somoni (API checklist B-03). */
export function formatMoney(amount: number, locale: AppLocale): string {
  return `${formatNumber(amount)}${NBSP}${CURRENCY[locale]}`;
}

/** "21.11.2026" */
export function formatDate(input: DateInput): string {
  const d = toDushanbe(input);
  return `${pad2(d.getUTCDate())}.${pad2(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`;
}

/** "28.11" (used with a weekday, e.g. «Шанбе, 28.11», board M08). */
export function formatDayMonth(input: DateInput): string {
  const d = toDushanbe(input);
  return `${pad2(d.getUTCDate())}.${pad2(d.getUTCMonth() + 1)}`;
}

/** 24-hour "14:30" */
export function formatTime(input: DateInput): string {
  const d = toDushanbe(input);
  return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
}

/** Sunday-first, matching Date#getUTCDay(). Capitalised as on M08 («Шанбе» / «Суббота»). */
const WEEKDAYS: Record<AppLocale, readonly string[]> = {
  tg: ["Якшанбе", "Душанбе", "Сешанбе", "Чоршанбе", "Панҷшанбе", "Ҷумъа", "Шанбе"],
  ru: ["Воскресенье", "Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота"],
};

export function formatWeekday(input: DateInput, locale: AppLocale): string {
  return WEEKDAYS[locale][toDushanbe(input).getUTCDay()];
}

/** Russian plural category for an integer: one / few / many. */
export function ruPluralCategory(n: number): "one" | "few" | "many" {
  const abs = Math.abs(n);
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  if (mod10 === 1 && mod100 !== 11) return "one";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "few";
  return "many";
}

export function ruPlural(n: number, forms: { one: string; few: string; many: string }): string {
  return forms[ruPluralCategory(n)];
}

/**
 * "12 дақиқа пеш" / "12 минут назад" (board M08).
 * Tajik nouns don't change after a number, so Tajik needs no plural forms.
 * The "just now" and "days" wordings have no artboard yet: TODO(Q26) native review.
 */
export function formatRelativeTime(
  input: DateInput,
  locale: AppLocale,
  now: DateInput = Date.now(),
): string {
  const then = input instanceof Date ? input.getTime() : new Date(input).getTime();
  const current = now instanceof Date ? now.getTime() : new Date(now).getTime();
  const minutes = Math.max(0, Math.floor((current - then) / 60_000));

  if (minutes < 1) return locale === "tg" ? "ҳозир" : "только что"; // TODO(Q26)

  if (minutes < 60) {
    return locale === "tg"
      ? `${minutes} дақиқа пеш`
      : `${minutes} ${ruPlural(minutes, { one: "минуту", few: "минуты", many: "минут" })} назад`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return locale === "tg"
      ? `${hours} соат пеш`
      : `${hours} ${ruPlural(hours, { one: "час", few: "часа", many: "часов" })} назад`;
  }

  const days = Math.floor(hours / 24);
  if (days < 7) {
    // TODO(Q26): no artboard shows days yet.
    return locale === "tg"
      ? `${days} рӯз пеш`
      : `${days} ${ruPlural(days, { one: "день", few: "дня", many: "дней" })} назад`;
  }

  return formatDate(input);
}

/** Keeps only the 9 national digits (drops +992 / 992 and any spaces). */
export function phoneDigits(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.length > 9 && digits.startsWith("992")) digits = digits.slice(3);
  return digits.slice(0, 9);
}

/** Input mask without the prefix: "931234567" → "93 123 45 67" (partial input allowed). */
export function formatPhoneMask(value: string): string {
  const d = phoneDigits(value);
  const parts = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean);
  return parts.join(" ");
}

/** "+992 93 123 45 67" */
export function formatPhone(value: string): string {
  return `+992${NBSP}${formatPhoneMask(value).replaceAll(" ", NBSP)}`;
}

/** Digits for a `tel:` link: "+992931234567". */
export function phoneHref(value: string): string {
  return `tel:+992${phoneDigits(value)}`;
}
