"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import type { AppLocale } from "@/i18n/routing";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { meQuery, RequireUser } from "@/features/auth";
import { categoriesQuery, districtsQuery } from "@/features/onboarding/api";
import { categoryIcon } from "@/features/onboarding/categoryIcon";
import { Link, useRouter } from "@/i18n/navigation";
import { ApiError } from "@/shared/api/error";
import type { Task } from "@/shared/api/marketplace";
import { CategoryPicker, type CategoryGroup } from "@/shared/forms/CategoryPicker";
import { DistrictSelect } from "@/shared/forms/DistrictSelect";
import { PhotoUploader, type PhotoItem } from "@/shared/forms/PhotoUploader";
import { BudgetSelector, TimeSelector, type TimeMode } from "@/shared/forms/TaskSelectors";
import { FocusLayout } from "@/shared/layout/Layouts";
import { formatDayMonth, formatRelativeTime, formatTime } from "@/shared/lib/format";
import { TypeBadge } from "@/shared/ui/Badge";
import { Button } from "@/shared/ui/Button";
import { RadioCard } from "@/shared/ui/Choice";
import { Price } from "@/shared/ui/Display";
import { Banner, InlineError } from "@/shared/ui/Feedback";
import { Icon } from "@/shared/ui/icons";
import { ListRowsSkeleton } from "@/shared/ui/Skeletons";
import { ConfirmDialog } from "@/shared/ui/Sheet";
import { TextField, Textarea } from "@/shared/ui/TextField";
import { useToast } from "@/shared/ui/Toast";
import { createTask, myTasksQuery, taskQuery, uploadTaskPhoto } from "./api";
import {
  ADDRESS_MAX,
  blockingServerErrors,
  clearAnswered,
  creationFailure,
  DESCRIPTION_MAX,
  emptyDraft,
  parseScheduled,
  photoProblem,
  toRequest,
  typeOfTiming,
  validateDetails,
  type DetailsField,
  type NewTaskRequest,
  type ServerErrors,
  type TaskDraft,
  type Timing,
} from "./newTask";
import { rememberMissingPhotos } from "./photoNotice";

const TOTAL = 4;
const MAX_PHOTOS = 5;

/** The time segment ↔ the API's timing (confirmed: no "flexible"; omitted timing = "today"). */
const MODE_OF: Record<Timing, TimeMode> = { urgent: "asap", today: "today", scheduled: "exact" };
const TIMING_OF: Partial<Record<TimeMode, Timing>> = { asap: "urgent", today: "today", exact: "scheduled" };
const MODES: readonly TimeMode[] = ["asap", "today", "exact"];

type LocalPhoto = { id: string; file: File; src: string };
type UploadState = "uploading" | "done" | "failed";

/**
 * `/tasks/new` (M04 / D04): type → category → details → review → POST /tasks, then the photos.
 * Urgent and one-off only: choosing a delivery in step 1 opens /deliveries/new (POST /deliveries).
 * Left out because the contract has no field for them: title and landmark.
 */
export function CreateTaskScreen() {
  return <RequireUser>{() => <Wizard />}</RequireUser>;
}

function Wizard() {
  const t = useTranslations("tasks.create");
  const tf = useTranslations("tasks.feed");
  const tc = useTranslations("common");
  const router = useRouter();
  const locale = useLocale();
  const client = useQueryClient();
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<TaskDraft>(() => emptyDraft("urgent"));
  const [photos, setPhotos] = useState<LocalPhoto[]>([]);
  const [tried, setTried] = useState({ category: false, details: false });
  const [serverErrors, setServerErrors] = useState<ServerErrors>({});
  /** Set once POST /tasks succeeded: from then on the draft can never be sent again. */
  const [created, setCreated] = useState<Task | null>(null);
  const [uploads, setUploads] = useState<Record<string, UploadState>>({});
  const [uploading, setUploading] = useState(false);
  /** Some photos failed after the task was created: the photos screen offers them again. */
  const [recovering, setRecovering] = useState(false);
  /** POST /tasks ended without a clear answer; `checked` once the user looked at their tasks. */
  const [unknown, setUnknown] = useState<{ checked: boolean } | null>(null);
  const [leaving, setLeaving] = useState(false);
  /** Step 1 chose a delivery: Next opens its own form (POST /deliveries). */
  const [delivery, setDelivery] = useState(false);
  /** Two quick clicks land before React re-renders: this blocks the second POST at once. */
  const sending = useRef(false);
  const update = (patch: Partial<TaskDraft>) => setDraft((d) => ({ ...d, ...patch }));

  const categories = useQuery(categoriesQuery(locale));
  const districts = useQuery(districtsQuery(locale));

  // Object URLs live as long as the wizard.
  const photosRef = useRef(photos);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.src)), []);
  // Braces: scrollTo returns a Promise in newer browsers, which must not become the cleanup.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  const dirty =
    draft.category !== null ||
    !!draft.description.trim() ||
    draft.district !== null ||
    !!draft.address.trim() ||
    photos.length > 0;

  /**
   * Each step is its own history entry (?step=n), so the browser's Back moves between steps.
   * Entries carry the id of this run of the wizard, so ones left by an earlier run (before a
   * reload, or before the wizard was reset after publishing) can be told apart and skipped.
   */
  function goTo(n: number) {
    setStep(n);
    // The current entry is always one of this run's (set up by the history effect below).
    const run = (window.history.state as { wizardRun?: unknown } | null)?.wizardRun;
    window.history.pushState({ wizardRun: run }, "", `${window.location.pathname}?step=${n}`);
  }

  /**
   * The published task takes over. Next keeps this page alive (Activity) for the browser's Back,
   * so the wizard is marked to start afresh once it is hidden (the layout effect below).
   */
  const handedOff = useRef(false);
  function handOff(taskId: number) {
    handedOff.current = true;
    router.replace(`/tasks/${taskId}`);
  }

  /** One by one, so a slow connection isn't flooded; a failed photo never undoes the task. */
  async function uploadPhotos(task: Task, list: LocalPhoto[]) {
    setUploading(true);
    let failed = 0;
    let sessionLost = false;
    for (const photo of list) {
      if (sessionLost) {
        failed += 1;
        setUploads((u) => ({ ...u, [photo.id]: "failed" }));
        continue;
      }
      setUploads((u) => ({ ...u, [photo.id]: "uploading" }));
      try {
        await uploadTaskPhoto(task.id, photo.file);
        setUploads((u) => ({ ...u, [photo.id]: "done" }));
      } catch (error) {
        failed += 1;
        setUploads((u) => ({ ...u, [photo.id]: "failed" }));
        // The BFF has already ended the session; the rest would fail the same way.
        if (error instanceof ApiError && error.status === 401) sessionLost = true;
      }
    }
    setUploading(false);
    void client.invalidateQueries({ queryKey: taskQuery(locale, task.id).queryKey });
    rememberMissingPhotos(task.id, failed);
    if (failed === 0) {
      toast({ kind: "success", text: t("published") });
      handOff(task.id);
    } else if (sessionLost) {
      // The task page's own request meets the ended session, and the shared 401 handling sends
      // the user to log in with this task as the way back; the notice there remembers the photos.
      handOff(task.id);
    } else {
      setRecovering(true);
    }
  }

  const publish = useMutation({
    // Never retried (QueryProvider: mutations retry false): there is no idempotency key.
    mutationFn: (body: NewTaskRequest) => createTask(body),
    onSuccess: (task) => {
      setUnknown(null);
      setCreated(task);
      void client.invalidateQueries({ queryKey: ["tasks"] });
      // The backend makes the author a customer (confirmed): refresh the user, and with it the
      // navigation of an executor-only account, now rather than when the cache goes stale.
      void client.invalidateQueries({ queryKey: meQuery.queryKey });
      void uploadPhotos(task, photos);
    },
    onError: (error) => {
      sending.current = false;
      const status = error instanceof ApiError ? error.status : null;
      if (creationFailure(status) === "unknown") {
        // The task may exist: say so, and make the user look before anything is sent again.
        setUnknown({ checked: false });
        return;
      }
      setUnknown(null);
      if (!(error instanceof ApiError)) return;
      // Field errors from the backend go back to the step that has the field.
      const next: ServerErrors = {};
      for (const [field, messages] of Object.entries(error.fields)) {
        if (["category", "description", "district", "address", "budget", "scheduled_at", "timing"].includes(field)) {
          const key = field === "budget" ? "amount" : field === "scheduled_at" || field === "timing" ? "time" : field;
          next[key as DetailsField] = messages[0] ?? t("refused");
        }
      }
      if (Object.keys(next).length) {
        setServerErrors(next);
        goTo(next.category ? 2 : 3);
      }
    },
  });

  /** A request in flight: only then are leaving and going back blocked. */
  const busy = publish.isPending || uploading;
  /** After creation the draft's controls stay off until the task page takes over. */
  const locked = busy || created !== null;

  const toTask = () => {
    if (!created) return;
    rememberMissingPhotos(created.id, photos.filter((p) => uploads[p.id] !== "done").length);
    toast({ kind: "success", text: t("published") });
    handOff(created.id);
  };

  // Hidden after the hand-off: start afresh, so the browser's Back finds a new wizard rather than
  // a finished one (Next's documented pattern for create forms kept alive by Activity).
  const resetPublish = useRef(publish.reset);
  useEffect(() => {
    resetPublish.current = publish.reset;
  });
  useLayoutEffect(
    () => () => {
      if (!handedOff.current) return;
      handedOff.current = false;
      photosRef.current.forEach((p) => URL.revokeObjectURL(p.src));
      sending.current = false;
      resetPublish.current();
      setStep(1);
      setDraft(emptyDraft("urgent"));
      setPhotos([]);
      setTried({ category: false, details: false });
      setServerErrors({});
      setCreated(null);
      setUploads({});
      setUploading(false);
      setRecovering(false);
      setUnknown(null);
      setLeaving(false);
    },
    [],
  );

  // The entry without ?step is the way out: with a draft it asks first, like the close button.
  const stepRef = useRef(step);
  const dirtyRef = useRef(dirty);
  const busyRef = useRef(busy);
  const toTaskRef = useRef<(() => void) | null>(null);
  const exitingRef = useRef(false);
  useEffect(() => {
    stepRef.current = step;
    dirtyRef.current = dirty;
    busyRef.current = busy;
    toTaskRef.current = created ? toTask : null;
  });
  useEffect(() => {
    // Runs again whenever the page is shown again (Activity), so an earlier exit is forgotten.
    exitingRef.current = false;
    const run = `${Date.now()}-${Math.random()}`;
    const at = (n: number) => `${window.location.pathname}?step=${n}`;
    const entry = { wizardRun: run };
    // A reload (or a reset after publishing) keeps ?step but not the draft: start again at step 1.
    if (new URLSearchParams(window.location.search).has("step")) window.history.replaceState(entry, "", at(1));
    else window.history.pushState(entry, "", at(1));
    const onPop = (event: PopStateEvent) => {
      if (exitingRef.current) return;
      const n = Number(new URLSearchParams(window.location.search).get("step"));
      if (busyRef.current) {
        // A request is in flight: stay where we are.
        window.history.pushState(entry, "", at(stepRef.current));
        return;
      }
      if (toTaskRef.current) {
        // Published (photos screen): Back never leads into the draft again, it goes to the task.
        toTaskRef.current();
        return;
      }
      const state: unknown = event.state;
      const ours =
        typeof state === "object" && state !== null && (state as { wizardRun?: unknown }).wizardRun === run;
      if (Number.isInteger(n) && n >= 1 && n <= TOTAL) {
        // A step of an earlier run has no draft behind it: keep going back past it.
        if (!ours) window.history.back();
        else setStep(n);
        return;
      }
      if (dirtyRef.current) {
        window.history.pushState(entry, "", at(stepRef.current));
        setLeaving(true);
        return;
      }
      exitingRef.current = true;
      window.history.back();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const close = () => {
    if (created) toTask();
    else router.push("/dashboard");
  };
  const nextButton = (label: string, onClick: () => void, extra?: Partial<Parameters<typeof Button>[0]>) => (
    <Button type="button" size="L" onClick={onClick} {...extra}>
      {label}
    </Button>
  );

  let screen: ReactNode;
  if (created && recovering) {
    const task = created;
    const retry = async () => {
      const failed = photos.filter((p) => uploads[p.id] === "failed");
      let left = failed.length;
      setUploading(true);
      for (const photo of failed) {
        setUploads((u) => ({ ...u, [photo.id]: "uploading" }));
        try {
          await uploadTaskPhoto(task.id, photo.file);
          setUploads((u) => ({ ...u, [photo.id]: "done" }));
          left -= 1;
        } catch (error) {
          setUploads((u) => ({ ...u, [photo.id]: "failed" }));
          if (error instanceof ApiError && error.status === 401) {
            // Same as the first attempt: the task page takes the user through login.
            rememberMissingPhotos(task.id, left);
            handOff(task.id);
            return;
          }
        }
      }
      setUploading(false);
      void client.invalidateQueries({ queryKey: taskQuery(locale, task.id).queryKey });
      rememberMissingPhotos(task.id, left);
      if (left === 0) {
        toast({ kind: "success", text: t("published") });
        handOff(task.id);
      }
    };
    screen = (
      <PhotosStep photos={photos} uploads={uploads} busy={uploading} onRetry={() => void retry()} onDone={toTask} />
    );
  } else if (step === 1) {
    const urgent = !delivery && draft.timing === "urgent";
    screen = (
      <FocusLayout
        step={1}
        total={TOTAL}
        onClose={close}
        dirty={dirty}
        locked={busy}
        next={nextButton(t("next"), () => (delivery ? router.push("/deliveries/new") : goTo(2)))}
      >
        <h1 className="text-h1 font-semibold">{t("typeTitle")}</h1>
        <fieldset className="flex flex-col gap-2">
          <legend className="sr-only">{t("typeTitle")}</legend>
          <RadioCard
            name="task-type"
            icon="zap"
            title={t("urgent")}
            description={t("urgentNote")}
            checked={urgent}
            onChange={() => {
              setDelivery(false);
              update({ timing: "urgent" });
            }}
          />
          <RadioCard
            name="task-type"
            icon="calendar"
            title={t("oneOff")}
            description={t("oneOffNote")}
            checked={!delivery && !urgent}
            onChange={() => {
              setDelivery(false);
              update({ timing: draft.timing === "urgent" ? "today" : draft.timing });
            }}
          />
          <RadioCard
            name="task-type"
            icon="truck"
            title={t("delivery")}
            description={t("deliveryNote")}
            checked={delivery}
            onChange={() => setDelivery(true)}
          />
        </fieldset>
      </FocusLayout>
    );
  } else if (step === 2) {
    const valid = draft.category !== null && categories.data?.some((c) => c.id === draft.category);
    const next = () => {
      setTried((x) => ({ ...x, category: true }));
      if (valid) goTo(3);
    };
    screen = (
      <FocusLayout
        step={2}
        total={TOTAL}
        onClose={close}
        onBack={() => goTo(1)}
        dirty={dirty}
        locked={busy}
        next={nextButton(t("next"), next, { disabled: !categories.data?.length })}
      >
        <h1 className="text-h1 font-semibold">{t("categoryTitle")}</h1>
        {categories.isPending ? (
          <ListRowsSkeleton rows={6} />
        ) : !categories.data ? (
          <InlineError
            title={t("categoriesError")}
            text={tf("errorText")}
            action={
              <Button variant="secondary" icon="refresh-cw" loading={categories.isFetching} onClick={() => categories.refetch()}>
                {t("retry")}
              </Button>
            }
          />
        ) : (
          <CategoryList
            categories={categories.data}
            value={draft.category}
            onChange={(id) => {
              update({ category: id });
              setServerErrors((e) => clearAnswered(e, { category: id }));
            }}
            error={
              serverErrors.category ?? (tried.category && !valid ? t("categoryRequired") : undefined)
            }
          />
        )}
      </FocusLayout>
    );
  } else if (step === 3) {
    screen = (
      <DetailsStep
        draft={draft}
        update={(patch) => {
          update(patch);
          // A changed field drops the backend's message about it.
          setServerErrors((e) => clearAnswered(e, patch));
        }}
        photos={photos}
        setPhotos={setPhotos}
        districts={districts.data ?? []}
        tried={tried.details}
        serverErrors={blockingServerErrors(serverErrors, draft)}
        onClose={close}
        onBack={() => goTo(2)}
        dirty={dirty}
        locked={busy}
        onNext={() => {
          setTried((x) => ({ ...x, details: true }));
          const errors = validateDetails(draft);
          const blocking = blockingServerErrors(serverErrors, draft);
          if (Object.keys(errors).length === 0 && Object.keys(blocking).length === 0) goTo(4);
          // The error summary sits at the top of the step.
          else window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
    );
  } else {
    screen = (
      <ReviewStep
        draft={draft}
        photos={photos.length}
        categoryName={categories.data?.find((c) => c.id === draft.category)?.name ?? ""}
        districtName={districts.data?.find((d) => d.id === draft.district)?.name ?? ""}
        onEdit={goTo}
        onClose={close}
        onBack={() => goTo(3)}
        dirty={dirty}
        busy={busy}
        locked={locked}
        error={publish.isError && !unknown ? publish.error : null}
        unknown={unknown}
        onChecked={() => setUnknown({ checked: true })}
        onPublish={() => {
          // One request at a time; after an unknown outcome, only once the user has checked.
          if (sending.current || locked || (unknown && !unknown.checked)) return;
          // The time may have passed while the user was on this step.
          if (Object.keys(validateDetails(draft)).length) {
            setTried((x) => ({ ...x, details: true }));
            goTo(3);
            return;
          }
          sending.current = true;
          publish.mutate(toRequest(draft));
        }}
      />
    );
  }
  return (
    <>
      {screen}
      <ConfirmDialog
        open={leaving}
        onOpenChange={setLeaving}
        title={tc("leave.title")}
        description={tc("leave.text")}
        confirmLabel={tc("leave.confirm")}
        danger
        onConfirm={() => {
          setLeaving(false);
          exitingRef.current = true;
          // Back past the wizard's own first entry; opened directly, there is nothing behind it.
          if (window.history.length > 2) window.history.go(-2);
          else router.push("/dashboard");
        }}
      />
    </>
  );
}

function CategoryList({
  categories,
  value,
  onChange,
  error,
}: {
  categories: { id: number; name: string; icon?: string }[];
  value: number | null;
  onChange: (id: number) => void;
  error?: string;
}) {
  const t = useTranslations("tasks.create");
  const groups = useMemo<CategoryGroup[]>(
    () => [
      {
        id: "all",
        name: "",
        categories: categories.map((c) => ({ id: String(c.id), name: c.name, icon: categoryIcon(c.icon) })),
      },
    ],
    [categories],
  );
  return (
    <CategoryPicker
      groups={groups}
      value={value === null ? [] : [String(value)]}
      onValueChange={(ids) => ids[0] && onChange(Number(ids[0]))}
      placeholder={t("categorySearch")}
      error={error}
    />
  );
}

function DetailsStep(p: {
  draft: TaskDraft;
  update: (patch: Partial<TaskDraft>) => void;
  photos: LocalPhoto[];
  setPhotos: (fn: (photos: LocalPhoto[]) => LocalPhoto[]) => void;
  districts: { id: number; name: string }[];
  tried: boolean;
  serverErrors: Partial<Record<DetailsField | "category", string>>;
  onClose: () => void;
  onBack: () => void;
  dirty: boolean;
  locked: boolean;
  onNext: () => void;
}) {
  const t = useTranslations("tasks.create");
  const { draft, update } = p;
  const [photoNote, setPhotoNote] = useState<string | null>(null);
  const errors = p.tried ? validateDetails(draft) : {};
  const message = (field: DetailsField): string | undefined => {
    if (p.serverErrors[field]) return p.serverErrors[field];
    const e = errors[field];
    if (!e) return undefined;
    if (field === "description") return t("descriptionRequired");
    if (field === "district") return t("districtRequired");
    if (field === "amount") return t("amountRequired");
    if (field === "address") return undefined; // maxLength keeps it in range
    if (e === "past") return t("past");
    return field === "date" ? t("dateInvalid") : t("timeInvalid");
  };
  const fields: DetailsField[] = ["description", "district", "date", "time", "amount"];
  const count = fields.filter((f) => message(f)).length;

  return (
    <FocusLayout
      step={3}
      total={TOTAL}
      onClose={p.onClose}
      onBack={p.onBack}
      dirty={p.dirty}
      locked={p.locked}
      next={
        <Button type="button" size="L" onClick={p.onNext}>
          {t("next")}
        </Button>
      }
    >
      <h1 className="text-h1 font-semibold">{t("detailsTitle")}</h1>
      {count > 0 && <Banner tone="danger">{t("errorsCount", { count })}</Banner>}
      <Textarea
        label={t("description")}
        helper={t("descriptionHelper")}
        value={draft.description}
        onChange={(e) => update({ description: e.target.value })}
        maxLength={DESCRIPTION_MAX}
        showCounter
        rows={5}
        error={message("description")}
      />
      <PhotoUploader
        max={MAX_PHOTOS}
        photos={p.photos.map((x): PhotoItem => ({ id: x.id, status: "done", src: x.src }))}
        onAdd={(files) => {
          // Checked here, before anything is sent: the BFF refuses files above 25 MB.
          const tooBig = files.filter((f) => photoProblem(f) === "tooBig").length;
          const notImage = files.some((f) => photoProblem(f) === "notImage");
          setPhotoNote(tooBig ? t("photoTooBig", { count: tooBig }) : notImage ? t("photoNotImage") : null);
          p.setPhotos((list) => [
            ...list,
            ...files
              .filter((f) => photoProblem(f) === null)
              .slice(0, MAX_PHOTOS - list.length)
              .map((file) => ({ id: crypto.randomUUID(), file, src: URL.createObjectURL(file) })),
          ]);
        }}
        onRemove={(id) =>
          p.setPhotos((list) => {
            const gone = list.find((x) => x.id === id);
            if (gone) URL.revokeObjectURL(gone.src);
            return list.filter((x) => x.id !== id);
          })
        }
        onRetry={() => {}}
      />
      {photoNote && (
        <p role="alert" className="-mt-2 text-sm text-danger-strong">
          {photoNote}
        </p>
      )}
      <TimeSelector
        modes={MODES}
        value={{ mode: MODE_OF[draft.timing], date: draft.date, time: draft.time }}
        onValueChange={(v) => update({ timing: TIMING_OF[v.mode] ?? "today", date: v.date, time: v.time })}
        helper={draft.timing === "urgent" ? t("urgentHelper") : undefined}
        dateError={message("date")}
        timeError={message("time")}
      />
      <DistrictSelect
        label={t("district")}
        options={p.districts.map((d) => ({ id: String(d.id), name: d.name }))}
        value={draft.district === null ? null : String(draft.district)}
        onValueChange={(id) => update({ district: Number(id) })}
        error={message("district")}
      />
      <TextField
        label={t("address")}
        helper={t("addressHelper")}
        icon="lock"
        value={draft.address}
        onChange={(e) => update({ address: e.target.value })}
        maxLength={ADDRESS_MAX}
        autoComplete="street-address"
      />
      <BudgetSelector
        value={{ mode: draft.budgetMode, amount: draft.amount }}
        onValueChange={(v) => update({ budgetMode: v.mode, amount: v.amount })}
        amountError={message("amount")}
      />
    </FocusLayout>
  );
}

function ReviewStep(p: {
  draft: TaskDraft;
  photos: number;
  categoryName: string;
  districtName: string;
  onEdit: (step: number) => void;
  onClose: () => void;
  onBack: () => void;
  dirty: boolean;
  /** POST /tasks or the photos are on their way. */
  busy: boolean;
  /** Busy, or the task already exists: nothing may change the draft or send it again. */
  locked: boolean;
  /** A refusal (4xx): nothing was created. */
  error: unknown;
  /** No clear answer: the task may exist. */
  unknown: { checked: boolean } | null;
  onChecked: () => void;
  onPublish: () => void;
}) {
  const t = useTranslations("tasks.create");
  const tc = useTranslations("common");
  const td = useTranslations("tasks.detail");
  const tcard = useTranslations("tasks.card");
  const locale = useLocale() as AppLocale;
  const client = useQueryClient();
  const { draft } = p;
  const at = draft.timing === "scheduled" ? parseScheduled(draft.date, draft.time) : null;
  const when =
    draft.timing === "urgent"
      ? tc("time.asap")
      : at
        ? `${formatDayMonth(at)}, ${formatTime(at)}`
        : tc("time.today");
  // Reading the user's own tasks is safe to repeat; it is the only way to settle an unknown outcome.
  const check = useMutation({
    mutationFn: () => client.fetchQuery(myTasksQuery(locale)),
    onSuccess: () => p.onChecked(),
  });
  const mine = check.data
    ? [...check.data.results].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5)
    : null;
  const mustCheck = !!p.unknown && !p.unknown.checked;

  return (
    <FocusLayout
      step={4}
      total={TOTAL}
      onClose={p.onClose}
      onBack={p.onBack}
      dirty={p.dirty && !p.locked}
      locked={p.busy}
      // After an unknown outcome the footer button needs the full width on phones; the top bar
      // keeps its back arrow.
      hideBackButton={p.unknown ? "mobile" : undefined}
      next={
        mustCheck ? (
          <Button type="button" size="L" icon="search" loading={check.isPending} onClick={() => check.mutate()}>
            {t("checkMine")}
          </Button>
        ) : (
          <Button
            type="button"
            size="L"
            loading={p.busy}
            loadingLabel={t("publishing")}
            disabled={p.locked && !p.busy}
            onClick={p.onPublish}
          >
            {p.unknown ? t("publishAgain") : t("publish")}
          </Button>
        )
      }
    >
      <h1 className="text-h1 font-semibold">{t("reviewTitle")}</h1>
      {p.unknown && (
        <Banner tone="warning" title={t("unknownTitle")}>
          {t("unknownText")}
        </Banner>
      )}
      {check.isError && <Banner tone="danger">{t("mineError")}</Banner>}
      {mine && (
        <section aria-labelledby="mine-title" className="flex flex-col gap-2">
          <h2 id="mine-title" className="text-h3 font-semibold">
            {t("mineTitle")}
          </h2>
          {mine.length ? (
            <ul className="flex flex-col gap-2">
              {mine.map((task) => (
                <li key={task.id}>
                  <Link
                    href={`/tasks/${task.id}`}
                    className="flex flex-col gap-0.5 rounded-md border border-border p-3 hover:bg-surface-alt"
                  >
                    <span className="line-clamp-2 text-body wrap-break-word">{task.description}</span>
                    <span className="text-[13px] text-text-secondary tabular-nums">
                      {td("number", { id: task.id })} · {formatRelativeTime(task.created_at, locale)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-body text-text-secondary">{t("mineEmpty")}</p>
          )}
          <p className="text-sm text-text-secondary">{t("mineHint")}</p>
        </section>
      )}
      {!!p.error && <Banner tone="danger">{t("refused")}</Banner>}
      <Section title={t("typeAndCategory")} disabled={p.locked} onEdit={() => p.onEdit(1)}>
        <div className="flex flex-wrap items-center gap-2">
          <TypeBadge type={typeOfTiming(draft.timing)} />
          <span className="text-body">{p.categoryName}</span>
        </div>
      </Section>
      <Section title={t("detailsTitle")} disabled={p.locked} onEdit={() => p.onEdit(3)}>
        <p className="text-body whitespace-pre-line wrap-break-word">{draft.description.trim()}</p>
        {p.photos > 0 && <span className="text-sm text-text-secondary">{t("photosCount", { count: p.photos })}</span>}
      </Section>
      <Section title={t("timePlace")} disabled={p.locked} onEdit={() => p.onEdit(3)}>
        <dl className="flex flex-col gap-1 text-body">
          <div className="flex flex-wrap gap-x-2">
            <dt className="text-text-secondary">{td("when")}</dt>
            <dd>{when}</dd>
          </div>
          <div className="flex flex-wrap gap-x-2">
            <dt className="text-text-secondary">{td("district")}</dt>
            <dd>{p.districtName}</dd>
          </div>
          {draft.address.trim() && (
            <div className="flex flex-wrap gap-x-2">
              <dt className="text-text-secondary">{td("address")}</dt>
              <dd className="wrap-break-word">{draft.address.trim()}</dd>
            </div>
          )}
        </dl>
      </Section>
      <Section title={td("budget")} disabled={p.locked} onEdit={() => p.onEdit(3)}>
        {draft.budgetMode === "fixed" && draft.amount ? (
          <Price amount={draft.amount} />
        ) : (
          <span className="text-body">{tcard("providersPropose")}</span>
        )}
      </Section>
      <Banner tone="safety">{t("privacy")}</Banner>
    </FocusLayout>
  );
}

/** After publishing: the photos that didn't upload, kept in memory so they can be sent again. */
function PhotosStep({
  photos,
  uploads,
  busy,
  onRetry,
  onDone,
}: {
  photos: LocalPhoto[];
  uploads: Record<string, UploadState>;
  busy: boolean;
  onRetry: () => void;
  onDone: () => void;
}) {
  const t = useTranslations("tasks.create");
  const tp = useTranslations("common.photos");
  // Only the photos that still have to be sent; the count is always the real number left.
  const pending = photos.filter((p) => uploads[p.id] !== "done");
  const failed = pending.filter((p) => uploads[p.id] === "failed").length;
  return (
    <FocusLayout
      title={t("photosTitle")}
      onClose={onDone}
      locked={busy}
      next={
        <Button type="button" size="L" disabled={busy} onClick={onDone}>
          {t("toTask")}
        </Button>
      }
    >
      <h1 className="text-h1 font-semibold">{t("photosTitle")}</h1>
      {(busy || failed > 0) && (
        <Banner tone="warning">{busy ? t("photosUploading") : t("photosFailedText", { count: failed })}</Banner>
      )}
      {pending.length > 0 && (
        <section aria-labelledby="pending-photos" className="flex flex-col gap-2">
          <h2 id="pending-photos" className="text-[13px] leading-4 text-text-secondary">
            {t("photosNotUploaded", { count: pending.length })}
          </h2>
          <ul className="flex flex-wrap gap-2">
            {pending.map((photo, i) => {
              const sending = uploads[photo.id] === "uploading";
              return (
                <li
                  key={photo.id}
                  aria-busy={sending || undefined}
                  className="relative size-24 shrink-0 overflow-hidden rounded-sm border border-danger bg-placeholder"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview */}
                  <img src={photo.src} alt={tp("alt", { index: i + 1 })} className="size-full object-cover" />
                  <span className="absolute inset-0 flex items-center justify-center bg-overlay-strong text-on-primary">
                    <Icon name={sending ? "refresh-cw" : "alert-circle"} size={24} className={sending ? "animate-spin" : undefined} />
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <div>
        <Button variant="secondary" icon="refresh-cw" loading={busy} disabled={failed === 0} onClick={onRetry}>
          {t("retryPhotos")}
        </Button>
      </div>
    </FocusLayout>
  );
}

function Section({
  title,
  onEdit,
  disabled,
  children,
}: {
  title: string;
  onEdit: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  const t = useTranslations("tasks.create");
  return (
    <section className="flex flex-col gap-2 border-b border-divider pb-4 last-of-type:border-b-0">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-h3 font-semibold">{title}</h2>
        <Button variant="ghost" size="S" aria-label={t("editLabel", { section: title })} disabled={disabled} onClick={onEdit}>
          {t("edit")}
        </Button>
      </div>
      {children}
    </section>
  );
}
