"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { useEffect } from "react";
import { PageLoading, RequireUser } from "@/features/auth";
import { useRouter } from "@/i18n/navigation";
import { categoriesQuery } from "./api";
import { CategoriesStep } from "./CategoriesStep";
import { DistrictsStep } from "./DistrictsStep";
import { clearOnboardingDraft, useOnboardingDraft } from "./draft";

/** Categories, districts, about, photo (Phase 2A). Prices and vehicle are not in the API. */
const TOTAL_STEPS = 4;

/** `/onboarding/provider`. Only providers ("Provider" or "Both"); customers go to the dashboard. */
export function OnboardingScreen() {
  return (
    <RequireUser>
      {(me) => (me.is_executor ? <ProviderOnboarding userId={me.id} /> : <ToDashboard />)}
    </RequireUser>
  );
}

/**
 * The answers live in the session draft (draft.ts), so moving between steps, switching the
 * language or reloading never loses them. Nothing is saved to the backend yet (B3).
 */
function ProviderOnboarding({ userId }: { userId: number }) {
  const router = useRouter();
  const locale = useLocale();
  const { ready, draft, update } = useOnboardingDraft(userId);
  // Shared with step 1 (same query key): step 2 is only valid with real, existing categories.
  const categories = useQuery(categoriesQuery(locale));
  const hasValidCategory = draft.categories.some((id) =>
    categories.data?.some((c) => c.id === id),
  );
  // A restored step 2 whose categories no longer exist goes back to step 1. Decided only from
  // loaded data: switching on loading or error states would remount step 1, whose own query
  // retries, and the two would alternate without end. If the list can't be loaded the ids
  // stay unchecked here; they are checked again before anything is saved (B3).
  const step = draft.step === 2 && categories.data && !hasValidCategory ? 1 : draft.step;
  const dirty = draft.categories.length > 0 || draft.districts.length > 0;

  // Leaving is explicit (confirmed when there are answers): the draft is discarded.
  const close = () => {
    clearOnboardingDraft();
    router.push("/dashboard");
  };

  // Each step starts at the top of the page, like a new screen.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  if (!ready) return <PageLoading />;

  if (step === 1) {
    return (
      <CategoriesStep
        step={1}
        total={TOTAL_STEPS}
        value={draft.categories}
        // step: 1 also fixes a restored step 2 that was sent back here (see above).
        onValueChange={(ids) => update({ step: 1, categories: ids })}
        onNext={(ids) => update({ step: 2, categories: ids })}
        onClose={close}
        dirty={dirty}
      />
    );
  }
  return (
    <DistrictsStep
      step={2}
      total={TOTAL_STEPS}
      value={draft.districts}
      onValueChange={(ids) => update({ districts: ids })}
      onNext={(ids) => {
        update({ districts: ids });
        // B2 ends here: About (step 3) and saving come in B3, so Next only validates.
      }}
      onBack={() => update({ step: 1 })}
      onClose={close}
      dirty={dirty}
    />
  );
}

function ToDashboard() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/dashboard");
  }, [router]);
  return <PageLoading />;
}
