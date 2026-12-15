import type { routing } from "./routing";
import type common from "../messages/tg/common.json";
import type auth from "../messages/tg/auth.json";
import type tasks from "../messages/tg/tasks.json";
import type profile from "../messages/tg/profile.json";
import type reviews from "../messages/tg/reviews.json";
import type offers from "../messages/tg/offers.json";
import type delivery from "../messages/tg/delivery.json";
import type chat from "../messages/tg/chat.json";
import type notifications from "../messages/tg/notifications.json";
import type vacancies from "../messages/tg/vacancies.json";
import type trust from "../messages/tg/trust.json";
import type reports from "../messages/tg/reports.json";
import type onboarding from "../messages/tg/onboarding.json";

/** Tajik (the default) is the reference shape; i18n/parity.ts checks Russian against it. */
export type AppMessages = {
  common: typeof common;
  auth: typeof auth;
  tasks: typeof tasks;
  profile: typeof profile;
  reviews: typeof reviews;
  offers: typeof offers;
  delivery: typeof delivery;
  chat: typeof chat;
  notifications: typeof notifications;
  vacancies: typeof vacancies;
  trust: typeof trust;
  reports: typeof reports;
  onboarding: typeof onboarding;
};

declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: AppMessages;
  }
}
