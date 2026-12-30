export type Rule = [limit: number, value: number, operation: "Коэф" | "Фикс"];
export type Master = { uid: string; display_name: string };
export type Shift = [branch: string, person: string, days: number[]];
// Supabase v2 stores workbook rows as arrays. Keep the existing column order.
export interface Workbook {
  P: string[][];
  L: string[][];
  C: string[][];
  H: string[][];
  O: Record<string, string[][]>;
  S: Record<string, Shift[]>;
  T: Record<string, Rule[]>;
  F: number[];
  B: [string, [string, number][], number][];
}
export type Snapshot = { body: Workbook; rev: number };
export const stages = [
  "Новый",
  "Диагностика",
  "Согласование",
  "Ожидание запчастей",
  "В работе",
  "Проверка",
  "Готово",
  "Выдан",
  "Отказ",
  "Без статуса",
];
export function normalizeOrder(row: string[]) {
  if (row.length >= 7) return row;
  const [date, device, jobs, comment, status, legacy] = row;
  const notes = [
    comment,
    status === "50/50" ? "Исходный статус — 50/50" : "",
    legacy ? "Из старой таблицы — " + legacy : "",
  ];
  return [
    date,
    device,
    jobs,
    notes.filter(Boolean).join("\n"),
    /^готово?$/i.test(status)
      ? "Готово"
      : status === "50/50"
        ? "В работе"
        : status || "Без статуса",
    "",
    "",
  ];
}
export function normalize(body: Workbook) {
  if (!body?.L) throw Error("Для этой базы требуется upgrade.sql");
  return {
    ...body,
    O: Object.fromEntries(
      Object.entries(body.O).map(([k, v]) => [k, v.map(normalizeOrder)]),
    ),
  };
}
export function matches(row: string[], q: string) {
  const text = row.join(" ").toLowerCase();
  return q
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((t) => text.includes(t));
}
export function replaceRow(
  rows: string[][],
  index: number,
  value: string[] | null,
) {
  if (!value) return rows.filter((_, i) => i !== index);
  return index < 0
    ? [value, ...rows]
    : rows.map((r, i) => (i === index ? value : r));
}
