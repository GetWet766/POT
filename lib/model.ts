export type Rule = [limit: number, value: number, operation: "Коэф" | "Фикс"];
export type Master = { uid: string; display_name: string };
export type Shift = [branch: string, person: string, days: number[]];
// Display model. The adapter in records.ts owns database column mappings.
export interface Workbook {
  P: string[][];
  L: string[][];
  C: string[][];
  H: string[][];
  O: Record<string, string[][]>;
  S: Record<string, Shift[]>;
  T: Record<string, Rule[]>;
  F: number[];
  laptopFees?: number[];
  B: [string, [string, number][], number][];
}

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
export function matches(row: string[], q: string) {
  const text = row.join(" ").toLowerCase();
  return q
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((t) => text.includes(t));
}
