# Strings pending native-speaker review (Q26)

All TG and RU text is a draft until a native speaker reviews it (plan Q26).

I wrote the strings below because no board or screen I have read shows them. They follow the glossary
(design requirements, section 11.3) and the tone of nearby screens. Review these first. JSON has no
comments, so they're tracked here instead of with `TODO(Q26)`.

| Namespace | Key | TG | RU | Written by me |
|---|---|---|---|---|
| common | loading | Бор шуда истодааст… | Загрузка… | RU |
| common | actions.clear | Тоза кардан | Очистить | TG |
| common | actions.removeItem | Нест кардан: {item} | Убрать: {item} | both |
| common | fields.districtSearch | Номи ноҳия | Название района | RU |
| common | fields.districtPlaceholder | Ноҳияро интихоб кунед | Выберите район | RU |
| common | fields.nothingFound | Ҳеҷ чиз ёфт нашуд | Ничего не найдено | RU |
| common | fields.codeDigit | Рақами {index} аз {total} | Цифра {index} из {total} | both |
| common | photos.remove, alt, failed | Акси {index} | Удалить фото / Фото {index} / Одно фото не загрузилось. Нажмите «Повторить». | RU (and TG alt) |
| common | categories.* (except search) | board 06 | Попробуйте другое слово или выберите из списка. / Очистить поиск / Выбрано: {count} | RU |
| common | time.date, time.time | Сана, Вақт | Дата, Время | RU |
| common | status.heading_to_pickup, heading_to_dropoff | tracker wording from the brief | tracker wording from the brief | no, but not on board 01 |
| trust | badgeLabel | board 07 | {level} — подробнее (the board has Tajik «маълумот» on the RU badge) | RU |
| trust | title, intro, understood, level0, criteria0–3 | board 08 | all RU | RU |
| trust | criteria2 | board 08 without its «(агар Q7)» note | | edited |
| profile | stats.* | board 07 | all RU | RU |
| offers | card.edit, card.withdraw | board 07 | Изменить, Отозвать | RU |
| common | nav.tabBarLabel | Навигатсия | Навигация (the RU screens keep the Tajik word) | RU |
| common | nav.breadcrumbs | Роҳи саҳифа | Путь (the screens say "Breadcrumb") | both |
| common | nav.menu.* (except label) | all | all | both: the open menu isn't drawn |
| common | nav.menu.label | Менюи профил | Меню профиля | RU |
| auth | phone.refused, phone.tooMany, phone.failed* | all | all | both |
| auth | phone.invalid, phone.sending, phone.tryAgain, phone.codeAfter, phone.tooManyTitle, phone.tooManyTimed | board M01 | all | RU |
| auth | code.label, code.resent, code.wrongOrExpired, code.tooMany, code.failed* | all | all | both |
| auth | code.verifying | board M01 | Проверяем… | RU |
| auth | register.nameRefused, register.failed* | all | all | both |
| auth | register.namePlaceholder, nameRequired, saving | board M02 | all | RU |
| auth | network.*, session.* | all | all | both |
| common | home.*, dashboard.*, notFound.*, errorPage.* | all | all | both: no board yet |

Formatter strings in `shared/lib/format.ts`:

| Rule | TG | RU |
|---|---|---|
| Under 1 minute | ҳозир | только что |
| Days ago | N рӯз пеш (board 07) | N день/дня/дней назад |
