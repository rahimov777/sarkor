/** One message file per feature namespace (plan §10.2): messages/{tg,ru}/<namespace>.json */
export const namespaces = [
  "common",
  "auth",
  "tasks",
  "profile",
  "reviews",
  "offers",
  "delivery",
  "chat",
  "notifications",
  "vacancies",
  "trust",
  "reports",
  "onboarding",
] as const;

export type Namespace = (typeof namespaces)[number];
