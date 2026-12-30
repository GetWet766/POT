import type { Workbook } from "./model";
export const types = [
  "Дисплей",
  "Аккумулятор",
  "Шлейф плата",
  "Аутсорсинг",
  "Прочее",
  "Ноутбук · Матрица",
  "Ноутбук · АКБ",
  "Ноутбук · Клавиатура",
  "Ноутбук · Прочее",
];
export const extras = [
  "Сложность ремонта",
  "Риски при ремонте",
  "Оригинальная запчасть",
];
export const fmt = (n: number) =>
  new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 }).format(n);
export const money = (n: number) => fmt(n) + " ₽";
export const numeric = (p: string) =>
  Number(p.replace(/^от/i, "").replace(/\s/g, ""));
export function initial() {
  return {
    mode: 0,
    part: 0,
    cost: [
      "790",
      "570",
      "1580",
      "17000",
      "15000",
      "1800",
      "28000",
      "",
      "",
      "",
      "",
      "",
    ],
    laptop: 0,
    flags: types.map(() => [false, false, true]),
    fault: {} as Record<string, boolean>,
    source: "",
  };
}
export type Draft = ReturnType<typeof initial>;
export type Entry = { draft: Draft; sum: number; time: string };
export function quote(
  data: Pick<Workbook, "T" | "F" | "laptopFees">,
  n: number,
  i = 3,
  flags: boolean[] = [],
) {
  const f = i >= 5 ? (data.laptopFees ?? data.F) : data.F,
    rule = data.T[types[i]]?.find(([limit]) => n <= limit);
  if (!rule || !(n > 0 && n <= 999999)) return null;
  const [, value, op] = rule,
    base = op === "Фикс" ? n + value : n * value;
  const raw =
    i === 3
      ? base * (1 + f[3] / 100) + f[4]
      : flags.reduce((x, v, j) => (v ? x * (1 + f[j] / 100) : x), base);
  const total = Math.ceil(raw / f[5] - 1e-10) * f[5] + f[6];
  return total > 0 ? { total, base } : null;
}
export function tariff(d: Draft) {
  return d.mode === 3
    ? 5 + d.laptop
    : d.mode === 1
      ? 3
      : d.part === 3
        ? 4
        : d.part;
}
export function costIndex(d: Draft) {
  const i = tariff(d);
  return d.mode === 2 ? 4 : i >= 4 ? i + 3 : i;
}
export function calculate(data: Workbook, draft: Draft) {
  const { mode, cost, flags, fault } = draft,
    i = tariff(draft),
    n = +cost[costIndex(draft)],
    f = data.F;
  if (!(n > 0 && n <= 999999)) return null;
  if (mode === 2) {
    const wear = data.B.reduce(
      (s, [, a, c], i) =>
        s +
        Math.min(
          c,
          a.reduce((x, [, p], j) => x + (fault[i + "-" + j] ? p : 0), 0),
        ),
      0,
    );
    const sale = +cost[6],
      repair = +cost[5];
    if (sale < 0 || repair < 0) return null;
    const sum = Math.max(0, (n * (100 - wear - f[7] - f[8])) / 100);
    return {
      sum,
      rows: [
        ["Износ", wear + "%"],
        ["Прочие вычеты", f[7] + f[8] + "%"],
        [
          "Прибыль",
          sale && sum
            ? money(
                (sale - sum) * (1 - f[11] / 100) -
                  (repair || f[10]) -
                  f[9] -
                  (sale * f[12]) / 100,
              )
            : "—",
        ],
      ],
    };
  }
  const q = quote(data, n, i, flags[i]);
  if (!q) return null;
  return {
    sum: q.total,
    rows: [
      [mode === 1 ? "Аутсорс" : "Запчасть", money(n)],
      ["Базовая наценка", money(q.base - n)],
      ["Доплаты и округление", money(q.total - q.base)],
      ["Доля себестоимости", fmt((n / q.total) * 100) + "%"],
    ],
  };
}
