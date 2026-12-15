"use client";

import { useLocale } from "next-intl";
import { useState } from "react";
import { AppBar, NotificationsLink } from "@/shared/layout/MobileBars";
import {
  AppLayout,
  ConversationLayout,
  FocusLayout,
  PublicLayout,
} from "@/shared/layout/Layouts";
import { Breadcrumbs, PageContainer, TwoColumns } from "@/shared/layout/PageParts";
import { StickyActionBar } from "@/shared/layout/StickyActionBar";
import type { Mode, Viewer } from "@/shared/layout/nav";
import { Button } from "@/shared/ui/Button";
import { cardClass } from "@/shared/ui/Cards";
import { Price } from "@/shared/ui/Display";
import { ListRow } from "@/shared/ui/ListRow";
import { Menu } from "@/shared/ui/Menu";
import { TabPanel, Tabs } from "@/shared/ui/Tabs";
import { TextField } from "@/shared/ui/TextField";
import { useToast } from "@/shared/ui/Toast";
import type { PreviewName } from "./names";

const user = (mode: Mode): Extract<Viewer, { kind: "user" }> => ({
  kind: "user",
  mode,
  name: mode === "customer" ? "Нилуфар Саидова" : "Фарҳод Назаров",
  tint: mode === "customer" ? "trust-2" : 1,
  unreadMessages: 2,
  unreadNotifications: 3,
});

/** Placeholder content only: no screen is implemented here. */
export function Preview({ name }: { name: PreviewName }) {
  const locale = useLocale();
  const p = (tg: string, ru: string) => (locale === "tg" ? tg : ru);
  const toast = useToast();
  const say = (text: string) => () => toast({ kind: "info", text });
  const actions = { onSwitchMode: say("switch mode"), onLogout: say("logout") };
  const [step, setStep] = useState(2);
  const [text, setText] = useState("");
  const [tab, setTab] = useState("open");
  const filler = (
    <div className={cardClass}>
      {Array.from({ length: 8 }, (_, i) => (
        <p key={i}>{p("Мазмуни намунавӣ", "Пример содержимого")}</p>
      ))}
    </div>
  );
  const primary = p("Пешниҳод додан", "Предложить цену");

  switch (name) {
    case "public-guest":
    case "public-customer":
      return (
        <PublicLayout
          viewer={name === "public-guest" ? { kind: "guest" } : user("customer")}
          active="tasks"
          returnUrl="/tasks"
          {...actions}
        >
          <PageContainer>
            <h1 className="text-h1 font-semibold lg:text-h1-lg">{p("Супоришҳо", "Задания")}</h1>
            {filler}
          </PageContainer>
        </PublicLayout>
      );
    case "app-top":
      return (
        <AppLayout
          viewer={user("customer")}
          active="myTasks"
          {...actions}
          bar={
            <AppBar
              title={p("Супоришҳои ман", "Мои задания")}
              actions={<NotificationsLink count={3} />}
            />
          }
        >
          <Tabs
            id="demo"
            label={p("Ҳолат", "Статус")}
            value={tab}
            onValueChange={setTab}
            items={[
              { value: "open", label: p("Кушода", "Открытые"), count: 2 },
              { value: "work", label: p("Дар иҷро", "В работе"), count: 1 },
              { value: "done", label: p("Анҷом ёфт", "Завершённые"), count: 14 },
              { value: "cancelled", label: p("Бекоршуда", "Отменённые") },
            ]}
          />
          <TabPanel id="demo" value={tab}>
            <div className="p-4">
              <ListRow
                card
                icon="briefcase"
                href="/vacancies/new"
                title={p("Корманд лозим аст?", "Ищете сотрудника?")}
                text={p("Ҷои кориро нашр кунед", "Опубликуйте вакансию")}
              />
            </div>
            <ListRow icon="settings" href="/settings" title={p("Танзимот", "Настройки")} meta="3" />
            <ListRow icon="log-out" onClick={say("row")} title={p("Баромадан", "Выйти")} />
            <p className="p-4">{tab}</p>
          </TabPanel>
        </AppLayout>
      );
    case "app-detail":
      return (
        <AppLayout
          viewer={user("provider")}
          active="findTasks"
          {...actions}
          bar={
            <AppBar
              title={p(
                "Насби кондитсионер дар хонаи ошёнаи чорум",
                "Установить кондиционер на четвёртом этаже",
              )}
              subtitle="№ 10482"
              backHref="/tasks"
              actions={
                <Menu
                  label={p("Амалҳо: шикоят", "Действия: пожаловаться")}
                  items={[
                    { label: p("Шикоят", "Пожаловаться"), icon: "flag", onSelect: say("report") },
                  ]}
                />
              }
            />
          }
          action={
            <StickyActionBar
              aboveTabBar
              summary={{ label: p("Нархи шумо", "Ваша цена"), value: <Price amount={1250} /> }}
            >
              <Button size="L" fullWidth>
                {primary}
              </Button>
            </StickyActionBar>
          }
        >
          <PageContainer>
            <Breadcrumbs
              items={[
                { label: p("Супоришҳо", "Задания"), href: "/tasks" },
                { label: p("Супориш № 10482", "Задание № 10482") },
              ]}
            />
            <TwoColumns
              asideLabel={p("Маълумот", "Сводка")}
              aside={
                <div className={cardClass}>
                  <Price amount={1250} />
                  <Button size="L" fullWidth className="max-lg:hidden">
                    {primary}
                  </Button>
                </div>
              }
            >
              {filler}
              <TextField label={p("Майдони охирин", "Последнее поле")} />
            </TwoColumns>
          </PageContainer>
        </AppLayout>
      );
    case "focus":
    case "focus-login": {
      const login = name === "focus-login";
      const total = login ? 2 : 4;
      const now = login ? Math.min(step, 2) - 1 : step;
      return (
        <FocusLayout
          step={Math.max(1, now)}
          total={total}
          narrow={login}
          dirty={text !== ""}
          onClose={say("closed")}
          onBack={now > 1 ? () => setStep(step - 1) : undefined}
          next={
            <Button size="L" onClick={() => setStep(Math.min(total, step + 1))}>
              {login ? p("Гирифтани рамз", "Получить код") : p("Ба пеш", "Далее")}
            </Button>
          }
        >
          <h1 className="text-h1 font-semibold">{p("Тафсилот", "Подробности")}</h1>
          <TextField
            label={p("Сарлавҳа", "Заголовок")}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          {!login && filler}
          <TextField label={p("Майдони охирин", "Последнее поле")} />
        </FocusLayout>
      );
    }
    case "messages":
    case "conversation":
      return (
        <ConversationLayout
          view={name === "messages" ? "list" : "conversation"}
          viewer={user("customer")}
          active="messages"
          {...actions}
          listTitle={p("Паёмҳо", "Сообщения")}
          listBar={
            <AppBar
              title={p("Паёмҳо", "Сообщения")}
              actions={<NotificationsLink count={3} />}
            />
          }
          list={
            <>
              <ListRow href="/messages/1" title="Фарҳод Назаров" meta="15:42" />
              <ListRow href="/messages/2" title="Сӯҳроб Мирзоев" meta="14:13" />
            </>
          }
          header={<AppBar title="Фарҳод Назаров" backHref="/messages" />}
          messagesLabel={p("Паёмҳо", "Сообщения")}
          messages={filler}
          composer={
            <div className="border-t border-border bg-surface p-2">
              <TextField label={p("Паём", "Сообщение")} />
            </div>
          }
        />
      );
  }
}
