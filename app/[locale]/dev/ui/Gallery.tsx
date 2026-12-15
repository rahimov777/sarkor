"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { CategoryPicker, type CategoryGroup } from "@/shared/forms/CategoryPicker";
import { DistrictSelect } from "@/shared/forms/DistrictSelect";
import { OtpInput } from "@/shared/forms/OtpInput";
import { PhoneField } from "@/shared/forms/PhoneField";
import { PhotoUploader, type PhotoItem } from "@/shared/forms/PhotoUploader";
import { PriceField } from "@/shared/forms/PriceField";
import { RatingInput, type RatingValue } from "@/shared/forms/RatingInput";
import {
  BudgetSelector,
  TimeSelector,
  type BudgetValue,
  type TimeValue,
} from "@/shared/forms/TaskSelectors";
import { STATUS_ROLE, type Status } from "@/shared/lib/status";
import { districts } from "@/shared/mocks/fixtures/districts";
import { Badge, StatusBadge, TypeBadge, VerifiedIndicator } from "@/shared/ui/Badge";
import { Button, type ButtonVariant } from "@/shared/ui/Button";
import {
  cardClass,
  MyOfferCard,
  OfferCard,
  TaskCard,
  TaskCardFeedFooter,
  TaskCardOwnerFooter,
  TaskCardProviderFooter,
  UserMiniCard,
} from "@/shared/ui/Cards";
import { Checkbox, CheckRow, Radio, RadioCard, Switch } from "@/shared/ui/Choice";
import {
  Avatar,
  FilterChip,
  KeyValueRow,
  Price,
  Rating,
  RemovableChip,
  StatsRow,
} from "@/shared/ui/Display";
import {
  Banner,
  EmptyState,
  ErrorState,
  InlineError,
  OfflineIndicator,
  ProgressBar,
  StepLabel,
} from "@/shared/ui/Feedback";
import { IconButton } from "@/shared/ui/IconButton";
import { Menu } from "@/shared/ui/Menu";
import { SearchField } from "@/shared/ui/SearchField";
import { SegmentedControl } from "@/shared/ui/SegmentedControl";
import { ConfirmDialog } from "@/shared/ui/Sheet";
import {
  ListRowsSkeleton,
  OfferCardSkeleton,
  ProfileHeaderSkeleton,
  SkeletonGroup,
  TaskCardSkeleton,
  VacancyCardSkeleton,
} from "@/shared/ui/Skeletons";
import { Textarea, TextField } from "@/shared/ui/TextField";
import { TextLink } from "@/shared/ui/TextLink";
import { Toast, useToast } from "@/shared/ui/Toast";
import { TrustBadge } from "@/shared/ui/TrustBadge";

/** Dev-only samples. Texts come from the boards; they aren't app messages. */
function Board({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-5 rounded-md border border-border bg-surface p-4"
    >
      <h2 id={id} className="text-h2 font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Grid({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-caption font-semibold text-text-secondary">{title}</h3>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,328px),1fr))] items-start gap-4">
        {children}
      </div>
    </div>
  );
}

function Row({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-caption font-semibold text-text-secondary">{title}</h3>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-5">{children}</div>
    </div>
  );
}

const noop = () => {};
const variants: ButtonVariant[] = ["primary", "secondary", "ghost", "danger"];

export function Gallery() {
  return (
    <>
      <Actions />
      <Inputs />
      <Display />
      <Overlays />
      <States />
    </>
  );
}

function usePick() {
  const locale = useLocale();
  return (tg: string, ru: string) => (locale === "tg" ? tg : ru);
}

function Actions() {
  const p = usePick();
  const labels: Record<ButtonVariant, string> = {
    primary: p("Пешниҳод фиристодан", "Отправить предложение"),
    secondary: p("Профилро дидан", "Смотреть профиль"),
    ghost: p("Бекор кардан", "Отмена"),
    danger: p("Шикоят кардан", "Пожаловаться"),
  };
  return (
    <Board id="b05" title="05 · Buttons & actions">
      {variants.map((v) => (
        <Row key={v} title={`${v}: default · disabled · loading`}>
          <Button variant={v} data-testid={`btn-${v}`}>
            {labels[v]}
          </Button>
          <Button variant={v} disabled>
            {labels[v]}
          </Button>
          <Button variant={v} loading loadingLabel={p("Фиристода истодааст…", "Отправляется…")}>
            {labels[v]}
          </Button>
        </Row>
      ))}
      <Row title="M 44 · L 52 · icons">
        <Button>{p("Давом додан", "Продолжить")}</Button>
        <Button size="L">{p("Давом додан", "Продолжить")}</Button>
        <Button variant="secondary" icon="phone">
          {p("Занг задан", "Позвонить")}
        </Button>
        <Button icon="message-square">{p("Паём навиштан", "Написать")}</Button>
      </Row>
      <Grid title="Full width · long label in 220px">
        <Button size="L" fullWidth>
          {labels.primary}
        </Button>
        <div className="w-[220px] max-w-full">
          <Button fullWidth>{p("Иҷрокунандаро интихоб кардан", "Выбрать этого исполнителя")}</Button>
        </div>
      </Grid>
      <Row title="Icon button: standard · disabled · 2 · 12 · 99+ · compact">
        <IconButton icon="arrow-left" label={p("Ба қафо", "Назад")} />
        <IconButton icon="send" label={p("Фиристодан", "Отправить")} disabled />
        <IconButton icon="message-square" label={p("Паёмҳо, 2 нав", "Сообщения, 2 новых")} count={2} />
        <IconButton icon="bell" label={p("Огоҳиномаҳо, 12 нав", "Уведомления, 12 новых")} count={12} />
        <IconButton
          icon="bell"
          label={p("Огоҳиномаҳо, зиёда аз 99", "Уведомления, более 99")}
          count={120}
        />
        <IconButton icon="more-vertical" label={p("Амалҳо", "Действия")} compact />
      </Row>
      <Row title="Link: inline · standalone">
        <p className="text-body">
          {p("Бо идома додан шумо ", "Продолжая, вы принимаете ")}
          <TextLink href="/dev/ui">{p("Шартҳои истифода", "Условия использования")}</TextLink>
          {p("-ро қабул мекунед.", ".")}
        </p>
        <TextLink href="/dev/ui" standalone chevron>
          {p("Ҳамаи пешниҳодҳо", "Все предложения")}
        </TextLink>
      </Row>
    </Board>
  );
}

function Inputs() {
  const p = usePick();
  const locale = useLocale();
  const [title, setTitle] = useState("Насби кондитсионер");
  const [phone, setPhone] = useState("931234567");
  const [code, setCode] = useState("48");
  const [price, setPrice] = useState<number | null>(1250);
  const [district, setDistrict] = useState<string | null>("sino");
  const [query, setQuery] = useState("кондитсионер");
  const [segment, setSegment] = useState("all");
  const [time, setTime] = useState<TimeValue>({ mode: "exact", date: "24112026", time: "1430" });
  const [budget, setBudget] = useState<BudgetValue>({ mode: "fixed", amount: 800 });
  const [rating, setRating] = useState<RatingValue | null>(4);
  const [cats, setCats] = useState(["plumbing", "ac"]);
  const [photos, setPhotos] = useState<PhotoItem[]>([
    { id: "1", status: "done" },
    { id: "2", status: "uploading", progress: 64 },
    { id: "3", status: "failed" },
  ]);
  const options = districts.map((d) => ({ id: d.id, name: d.name[locale] }));
  const groups: CategoryGroup[] = [
    {
      id: "home",
      name: p("Таъмири хона", "Ремонт и дом"),
      categories: [
        { id: "plumbing", name: p("Сантехника", "Сантехника"), icon: "droplet" },
        { id: "electric", name: p("Корҳои барқӣ", "Электрика"), icon: "plug" },
        { id: "ac", name: p("Кондитсионер", "Кондиционеры"), icon: "snowflake" },
      ],
    },
    {
      id: "delivery",
      name: p("Расонидан", "Доставка"),
      categories: [{ id: "courier", name: p("Курерӣ · пиёда", "Курьер"), icon: "truck" }],
    },
  ];
  const label = p("Сарлавҳа", "Заголовок");
  return (
    <Board id="b06" title="06 · Inputs">
      <Grid title="Text field: empty · filled · error · disabled">
        <TextField
          label={label}
          placeholder={p("Масалан: насби кондитсионер", "Например: установка кондиционера")}
          helper={p("Кӯтоҳ ва фаҳмо", "Коротко и понятно")}
          maxLength={80}
          showCounter
        />
        <TextField
          label={label}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          helper={p("Кӯтоҳ ва фаҳмо", "Коротко и понятно")}
          maxLength={80}
          showCounter
        />
        <TextField label={label} error={p("Сарлавҳаро нависед", "Введите заголовок")} />
        <TextField
          label={p("Ном", "Имя")}
          defaultValue="Нилуфар"
          disabled
          helper={p("Номро дар Танзимот иваз кунед", "Имя можно изменить в Настройках")}
        />
      </Grid>
      <Grid title="Textarea">
        <Textarea
          label={p("Тавсиф", "Описание")}
          defaultValue={"Кондитсионери нав, 12 000 BTU.\nОшёнаи 4, лифт ҳаст. Блоки берунӣ ба балкон."}
          maxLength={1000}
          showCounter
        />
        <Textarea label={p("Тавсиф", "Описание")} error={p("Тавсифро нависед", "Введите описание")} />
      </Grid>
      <Grid title="Phone">
        <PhoneField
          value={phone}
          onValueChange={setPhone}
          helper={p("Рамзи SMS ба ин рақам меояд", "На этот номер придёт SMS-код")}
        />
        <PhoneField
          value="93123 4"
          onValueChange={noop}
          error={p("Рақам бояд 9 рақам дошта бошад", "Номер должен содержать 9 цифр")}
        />
      </Grid>
      <Grid title="Code input: default · error · locked">
        <OtpInput
          label={p("Рамз", "Код")}
          value={code}
          onValueChange={setCode}
          hint={p("Рамзи нав баъд аз 0:42", "Новый код через 0:42")}
        />
        <OtpInput
          label={p("Рамз", "Код")}
          value="4831"
          onValueChange={noop}
          error={p("Рамз нодуруст аст. 2 кӯшиш монд.", "Код неверный. Осталось 2 попытки.")}
        />
        <OtpInput
          label={p("Рамз", "Код")}
          value=""
          onValueChange={noop}
          locked
          error={p(
            "Кӯшишҳо тамом шуданд. Баъд аз 15:00 дубора кӯшиш кунед.",
            "Попытки закончились. Попробуйте снова после 15:00.",
          )}
        />
      </Grid>
      <Grid title="Price">
        <PriceField
          label={p("Нархи шумо", "Ваша цена")}
          value={price}
          onValueChange={setPrice}
          helper={p("Маблағи пурра барои кор", "Полная сумма за работу")}
        />
        <PriceField
          label={p("Нархи шумо", "Ваша цена")}
          value={null}
          onValueChange={noop}
          error={p("Нархро ворид кунед", "Введите цену")}
        />
      </Grid>
      <Grid title="District: selected · empty · error · disabled">
        <DistrictSelect options={options} value={district} onValueChange={setDistrict} />
        <DistrictSelect options={options} value={null} onValueChange={noop} />
        <DistrictSelect
          options={options}
          value={null}
          onValueChange={noop}
          error={p("Ноҳияро интихоб кунед", "Выберите район")}
        />
        <DistrictSelect options={options} value="sino" onValueChange={noop} disabled />
      </Grid>
      <Grid title="Search">
        <SearchField
          label={p("Ҷустуҷӯ", "Поиск")}
          placeholder={p("Ҷустуҷӯи супоришҳо", "Поиск заданий")}
          value={query}
          onValueChange={setQuery}
        />
      </Grid>
      <Grid title="Checkbox · radio · switch">
        <div>
          <Checkbox defaultChecked>{p("Ин корбарро манъ кардан", "Блокировать пользователя")}</Checkbox>
          <Checkbox>{p("Ин корбарро манъ кардан", "Блокировать пользователя")}</Checkbox>
          <Checkbox disabled>{p("Ғайрифаъол", "Недоступно")}</Checkbox>
        </div>
        <div role="radiogroup" aria-label={p("Забон", "Язык")}>
          <Radio name="lang" defaultChecked>
            Тоҷикӣ
          </Radio>
          <Radio name="lang">Русский</Radio>
        </div>
        <div>
          <Switch defaultChecked>{p("Танҳо фаврӣ", "Только срочные")}</Switch>
          <Switch>{p("Танҳо фаврӣ", "Только срочные")}</Switch>
        </div>
      </Grid>
      <Grid title="Segmented control">
        <SegmentedControl
          label={p("Навъ", "Тип")}
          value={segment}
          onValueChange={setSegment}
          options={[
            { value: "all", label: p("Ҳама", "Все") },
            { value: "urgent", label: p("Фаврӣ", "Срочно") },
            { value: "task", label: p("Супориш", "Задание") },
            { value: "delivery", label: p("Расонидан", "Доставка") },
          ]}
        />
      </Grid>
      <Grid title="Time · budget">
        <TimeSelector value={time} onValueChange={setTime} />
        <BudgetSelector value={budget} onValueChange={setBudget} />
      </Grid>
      <Grid title="Radio card with icon · check row">
        <div role="radiogroup" aria-label={p("Навъ", "Тип")} className="flex flex-col gap-2">
          <RadioCard
            name="type"
            icon="zap"
            defaultChecked
            title={p("Кори фаврӣ", "Срочная работа")}
            description={p("Ҳарчи зудтар", "Как можно скорее. Показывается первым в ленте")}
          />
          <RadioCard
            name="type"
            icon="clipboard-list"
            title={p("Супориши якдафъаина", "Разовое задание")}
            description={p("Дар вақти қулай", "Работа в удобное для вас время")}
          />
        </div>
        <div>
          <CheckRow icon="plug" label={p("Корҳои барқӣ", "Электрика")} defaultChecked />
          <CheckRow
            icon="truck"
            label={p("Курерӣ", "Курьер")}
            description={p("Қадами нақлиёт илова мешавад", "Добавится шаг о транспорте")}
          />
        </div>
      </Grid>
      <Grid title="Photos · rating">
        <PhotoUploader
          photos={photos}
          onAdd={(files) =>
            setPhotos((l) => [
              ...l,
              ...files.map((f, i) => ({ id: `${f.name}-${l.length + i}`, status: "done" as const })),
            ])
          }
          onRemove={(id) => setPhotos((l) => l.filter((x) => x.id !== id))}
          onRetry={(id) =>
            setPhotos((l) => l.map((x) => (x.id === id ? { ...x, status: "done" as const } : x)))
          }
        />
        <RatingInput label={p("Баҳо", "Оценка")} value={rating} onValueChange={setRating} />
        <RatingInput
          label={p("Баҳо", "Оценка")}
          value={null}
          onValueChange={noop}
          error={p("Баҳо гузоред — ин ҳатмист", "Поставьте оценку — это обязательно")}
        />
      </Grid>
      <Grid title="Category picker: multi (type «сантехнк» for no results) · single with error">
        <CategoryPicker groups={groups} value={cats} onValueChange={setCats} multiple showCount />
        <CategoryPicker
          groups={groups}
          value={[]}
          onValueChange={noop}
          error={p("Категорияро интихоб кунед", "Выберите категорию")}
        />
      </Grid>
    </Board>
  );
}

function Display() {
  const p = usePick();
  const t = useTranslations("offers.card");
  const r = useTranslations("reports");
  const [on, setOn] = useState(true);
  const menu = (
    <Menu
      compact
      label={r("menuLabel")}
      items={[{ label: r("report"), icon: "flag", onSelect: noop }]}
    />
  );
  const offer = {
    provider: {
      name: "Фарҳод Назаров",
      href: "/dev/ui",
      trust: 3 as const,
      rating: 4.9,
      reviews: 37,
      jobsInCategory: 28,
    },
    price: 750,
    availability: p("Имрӯз аз 16:00", "Сегодня с 16:00"),
    message: p(
      "Салом! 6 сол таҷриба дорам, асбобҳоро худам меорам. Насб бо кафолати 6 моҳ. Метавонам имрӯз соати 16:00 оям ва то бегоҳ тамом кунам.",
      "Здравствуйте! Опыт 6 лет, инструмент свой. Установка с гарантией 6 месяцев. Могу приехать сегодня в 16:00 и закончить к вечеру.",
    ),
    menu,
  };
  const task = {
    href: "/dev/ui",
    type: "urgent" as const,
    title: p("Насби кондитсионер дар хона", "Установить кондиционер в квартире"),
    price: 800,
    location: p("н. Сино", "р-н Сино"),
    when: p("Имрӯз, то 18:00", "Сегодня, до 18:00"),
  };
  const posted = p("12 дақиқа пеш", "12 минут назад");
  return (
    <Board id="b07" title="07 · Badges & cards">
      <Row title="Type · trust 1, 2, 3 (tap) · verified · info">
        <TypeBadge type="urgent" />
        <TypeBadge type="one_time" />
        <TypeBadge type="delivery" />
        <TrustBadge level={1} userName="Бахтиёр Раҳимов" />
        <TrustBadge level={2} userName="Нилуфар Саидова" showVerifiedLevel />
        <TrustBadge level={3} userName="Фарҳод Назаров" />
        <VerifiedIndicator />
        <Badge>{p("Пурра", "Полный день")}</Badge>
      </Row>
      <Row title="Status badges">
        {(Object.keys(STATUS_ROLE) as Status[]).map((s) => (
          <StatusBadge key={s} status={s} />
        ))}
      </Row>
      <Row title="Chips">
        <FilterChip selected={on} onClick={() => setOn(!on)}>
          {p("Фаврӣ", "Срочно")}
        </FilterChip>
        <FilterChip selected={false} onClick={noop}>
          {p("То 500 сомонӣ", "До 500 сомони")}
        </FilterChip>
        <RemovableChip onRemove={noop}>{p("н. Сино", "р-н Сино")}</RemovableChip>
      </Row>
      <Row title="Avatar · price · rating">
        <Avatar name="Фарҳод Назаров" size="S" />
        <Avatar name="Бахтиёр Раҳимов" tint={2} />
        <Avatar name="Шуҳрат Каримов" tint={3} size="L" />
        <Avatar name="Фарҳод Назаров" size="XL" />
        <Avatar size="XL" />
        <Price amount={1250} />
        <Price amount={300} from />
        <Price amount={750} size="L" />
        <Rating value={4.9} reviews={37} />
        <Rating value={5} reviews={61} />
      </Row>
      <Row title="Stats · key-value">
        <StatsRow jobs={42} rating={4.9} reviews={37} />
        <KeyValueRow icon="clock" label={p("Вақт", "Время")}>
          {p("Ҳарчи зудтар · имрӯз", "Срочно · сегодня")}
        </KeyValueRow>
      </Row>
      <Grid title="User mini-card: compact · full">
        <UserMiniCard
          name="Нилуфар Саидова"
          tint="trust-2"
          rating={4.8}
          reviews={12}
          trust={1}
          href="/dev/ui"
        />
        <UserMiniCard
          name="Нилуфар Саидова"
          tint="trust-2"
          rating={4.8}
          reviews={12}
          trust={1}
          memberSince={p("Аъзо аз марти 2025", "На Sarkor с марта 2025")}
          phoneVerified
        />
      </Grid>
      <Grid title="Task card: feed · providers propose · provider action · my offer · owner · provider list">
        <TaskCard {...task} posted={posted} footer={<TaskCardFeedFooter offers={3} />} />
        <TaskCard
          {...task}
          type="one_time"
          title={p(
            "Тоза кардани хонаи 3-ҳуҷрагӣ пас аз таъмир, тирезаҳо ва балкон ҳам",
            "Уборка 3-комнатной квартиры после ремонта, окна и балкон тоже",
          )}
          price={null}
          flexible
          when={p("Вақти чандир", "Гибкое время")}
          posted={posted}
          footer={<TaskCardFeedFooter offers={0} />}
        />
        <TaskCard
          {...task}
          posted={posted}
          footer={
            <TaskCardFeedFooter
              offers={1}
              action={
                <Button variant="secondary" size="S">
                  {t("offer")}
                </Button>
              }
            />
          }
        />
        <TaskCard
          {...task}
          type="delivery"
          posted={posted}
          footer={<TaskCardFeedFooter offers={5} myOffer={380} />}
        />
        <TaskCard
          {...task}
          status="in_progress"
          footer={<TaskCardOwnerFooter name="Фарҳод Назаров" trust={3} />}
        />
        <TaskCard
          {...task}
          status="not_selected"
          footer={<TaskCardProviderFooter amount={750} />}
        />
      </Grid>
      <Grid title="Offer card: default · selected · not selected · mine">
        <OfferCard
          {...offer}
          actions={
            <>
              <Button variant="secondary">{t("profile")}</Button>
              <Button>{t("select")}</Button>
            </>
          }
        />
        <OfferCard
          {...offer}
          variant="selected"
          actions={
            <Button variant="secondary" icon="message-square">
              {t("message")}
            </Button>
          }
        />
        <OfferCard {...offer} variant="not-selected" />
        <MyOfferCard
          sentAt={p("Имрӯз, 13:05", "Сегодня, 13:05")}
          price={750}
          availability={offer.availability}
          message={offer.message}
          actions={
            <>
              <Button variant="secondary">{t("edit")}</Button>
              <Button variant="ghost">{t("withdraw")}</Button>
            </>
          }
        />
      </Grid>
    </Board>
  );
}

function Overlays() {
  const p = usePick();
  const t = useTranslations("common.actions");
  const toast = useToast();
  const [dialog, setDialog] = useState<"leave" | "block" | null>(null);
  const texts = {
    success: p("Пешниҳод фиристода шуд", "Предложение отправлено"),
    error: p("Пайваст нашуд.", "Не удалось подключиться."),
    info: p("Рамз дубора фиристода шуд", "Код отправлен повторно"),
  };
  const retry = { label: t("retry"), onClick: noop };
  return (
    <Board id="b08" title="08 · Sheets, dialogs, toasts, banners">
      <Row title="Open: confirm · danger confirm · toasts">
        <Button variant="secondary" onClick={() => setDialog("leave")}>
          {p("Тасдиқ", "Подтверждение")}
        </Button>
        <Button variant="secondary" onClick={() => setDialog("block")}>
          {p("Манъ", "Блокировка")}
        </Button>
        <Button variant="secondary" onClick={() => toast({ kind: "success", text: texts.success })}>
          Toast: success
        </Button>
        <Button
          variant="secondary"
          onClick={() => toast({ kind: "error", text: texts.error, action: retry })}
        >
          Toast: error
        </Button>
      </Row>
      <ConfirmDialog
        open={dialog === "leave"}
        onOpenChange={() => setDialog(null)}
        title={p("Бе захира баромадан?", "Выйти без сохранения?")}
        description={p(
          "Маълумоти воридкардаи шумо нигоҳ дошта намешавад.",
          "Введённые данные не сохранятся.",
        )}
        confirmLabel={p("Баромадан", "Выйти")}
        onConfirm={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog === "block"}
        onOpenChange={() => setDialog(null)}
        danger
        title={p("Корбарро манъ мекунед?", "Заблокировать пользователя?")}
        description={p(
          "Фарҳод Назаров дигар ба шумо навишта наметавонад. Чат танҳо барои хондан мемонад.",
          "Фарҳод Назаров больше не сможет вам писать. Чат останется только для чтения.",
        )}
        confirmLabel={p("Манъ кардан", "Заблокировать")}
        onConfirm={() => setDialog(null)}
      />
      <Grid title="Toast">
        <Toast kind="success" text={texts.success} />
        <Toast kind="error" text={texts.error} action={retry} onClose={noop} />
        <Toast kind="info" text={texts.info} />
      </Grid>
      <Grid title="Banners">
        <Banner tone="info">
          {p(
            "Суроғаи дақиқ пас аз интихоби иҷрокунанда нишон дода мешавад.",
            "Точный адрес будет показан после выбора исполнителя.",
          )}
        </Banner>
        <Banner
          tone="warning"
          title={p("Профил пурра нест", "Профиль не заполнен")}
          action={
            <Button variant="secondary">{p("Профилро пур кардан", "Заполнить профиль")}</Button>
          }
        >
          {p(
            "Барои пешниҳод фиристодан профили иҷрокунандаро пур кунед.",
            "Чтобы отправить предложение, заполните профиль исполнителя.",
          )}
        </Banner>
        <Banner tone="safety" title={p("Бехатарӣ", "Безопасность")}>
          {p(
            "Ба шахсони ношинос пешпардохт накунед. Муоширатро дар Sarkor нигоҳ доред.",
            "Не вносите предоплату незнакомым людям. Общайтесь внутри Sarkor.",
          )}
        </Banner>
        <Banner tone="moderation" title={p("Ҷои корӣ дар баррасӣ", "Вакансия на проверке")}>
          {p(
            "Модератор онро тафтиш мекунад. Пас аз тасдиқ огоҳ мешавед.",
            "Модератор её проверяет. Мы сообщим о результате.",
          )}
        </Banner>
        <Banner tone="success" title={p("Шуморо интихоб карданд", "Вас выбрали")}>
          {p("Суроға ва телефон акнун кушодаанд.", "Адрес и телефон теперь открыты.")}
        </Banner>
        <Banner tone="danger">{texts.error}</Banner>
        <Banner tone="neutral">{p("Супориш бекор шуд.", "Задание отменено.")}</Banner>
      </Grid>
      <OfflineIndicator />
    </Board>
  );
}

function States() {
  const p = usePick();
  const t = useTranslations("common.actions");
  return (
    <Board id="b09" title="09 · Skeletons, empty & error states">
      <SkeletonGroup className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,328px),1fr))] items-start gap-4">
        <TaskCardSkeleton />
        <OfferCardSkeleton />
        <VacancyCardSkeleton />
        <ProfileHeaderSkeleton />
        <ListRowsSkeleton />
      </SkeletonGroup>
      <Grid title="Empty">
        <EmptyState
          icon="sliders-horizontal"
          title={p("Бо ин филтрҳо супориш нест", "По этим фильтрам заданий нет")}
          text={p(
            "Филтрҳоро кам кунед ё ноҳияи дигарро интихоб намоед.",
            "Уберите часть фильтров или выберите другой район.",
          )}
          action={
            <Button variant="secondary">{p("Тоза кардани филтрҳо", "Сбросить фильтры")}</Button>
          }
        />
      </Grid>
      <Grid title="Error: full page · inline">
        <ErrorState
          title={p("Саҳифа бор нашуд", "Страница не загрузилась")}
          text={p(
            "Пайвасти интернетро санҷед ва дубора кӯшиш кунед.",
            "Проверьте интернет и попробуйте ещё раз.",
          )}
          action={
            <Button icon="refresh-cw">{p("Дубора кӯшиш кардан", "Попробовать снова")}</Button>
          }
          link={
            <TextLink href="/dev/ui" standalone>
              {p("Ба саҳифаи асосӣ", "На главную")}
            </TextLink>
          }
        />
        <InlineError
          title={p("Пешниҳодҳо бор нашуданд", "Не удалось загрузить предложения")}
          text={p(
            "Пайваст қатъ шуд. Дигар қисмҳои саҳифа кор мекунанд.",
            "Соединение прервалось. Остальная часть страницы работает.",
          )}
          action={
            <Button variant="secondary" icon="refresh-cw">
              {t("retry")}
            </Button>
          }
        />
      </Grid>
      <Grid title="Wizard progress">
        <div className={cardClass}>
          <StepLabel step={2} total={4} />
          <ProgressBar step={2} total={4} />
        </div>
      </Grid>
    </Board>
  );
}
