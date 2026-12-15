/**
 * Dushanbe districts for mock reference data (board M08). The final list is open (Q14).
 * `name` is the field/list label; `short` is used in route lines («н. Шоҳмансур → н. Сино» /
 * «Шохмансур → Сино»).
 */
export type DistrictFixture = {
  id: string;
  name: { tg: string; ru: string };
  short: { tg: string; ru: string };
};

export const districts: DistrictFixture[] = [
  { id: "sino", name: { tg: "н. Сино", ru: "р-н Сино" }, short: { tg: "н. Сино", ru: "Сино" } },
  {
    id: "firdavsi",
    name: { tg: "н. Фирдавсӣ", ru: "р-н Фирдавси" },
    short: { tg: "н. Фирдавсӣ", ru: "Фирдавси" },
  },
  {
    id: "shohmansur",
    name: { tg: "н. Шоҳмансур", ru: "р-н Шохмансур" },
    short: { tg: "н. Шоҳмансур", ru: "Шохмансур" },
  },
  {
    id: "ismoili-somoni",
    name: { tg: "н. Исмоили Сомонӣ", ru: "р-н Исмоили Сомони" },
    short: { tg: "н. Исмоили Сомонӣ", ru: "Исмоили Сомони" },
  },
];
