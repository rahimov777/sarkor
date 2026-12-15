/**
 * Type-only check: `tsc --noEmit` fails if a Russian file is missing a key the Tajik file has.
 * Nothing imports this file at runtime.
 */
import type { AppMessages } from "./messages";
import common from "../messages/ru/common.json";
import auth from "../messages/ru/auth.json";
import tasks from "../messages/ru/tasks.json";
import profile from "../messages/ru/profile.json";
import reviews from "../messages/ru/reviews.json";
import offers from "../messages/ru/offers.json";
import delivery from "../messages/ru/delivery.json";
import chat from "../messages/ru/chat.json";
import notifications from "../messages/ru/notifications.json";
import vacancies from "../messages/ru/vacancies.json";
import trust from "../messages/ru/trust.json";
import reports from "../messages/ru/reports.json";
import onboarding from "../messages/ru/onboarding.json";

export const ruMessages = {
  common,
  auth,
  tasks,
  profile,
  reviews,
  offers,
  delivery,
  chat,
  notifications,
  vacancies,
  trust,
  reports,
  onboarding,
} satisfies AppMessages;
