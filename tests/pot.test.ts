import test from "node:test";
import assert from "node:assert/strict";
import { calculate, initial, quote, numeric } from "../lib/calculation";
import {
  normalizeOrder,
  replaceRow,
  matches,
  type Workbook,
} from "../lib/model";
import { write, valid } from "../lib/database";
import type { SupabaseClient } from "@supabase/supabase-js";
const sample: Workbook = {
  T: {
    Дисплей: [
      [1500, 3300, "Фикс"],
      [3200, 3500, "Фикс"],
    ],
    Аккумулятор: [[2000, 2800, "Фикс"]],
    "Шлейф плата": [[2000, 2800, "Фикс"]],
    Аутсорсинг: [
      [2000, 2000, "Фикс"],
      [999999, 1.45, "Коэф"],
    ],
  },
  F: [20, 15, 25, 10, -10, 100, 590, 5, 15, 1000, 1000, 6, 1],
  B: [
    [
      "Экран",
      [
        ["A", 20],
        ["B", 30],
      ],
      30,
    ],
  ],
  C: [],
  P: [],
  L: [],
  O: {},
  S: {},
  H: [],
};
test("Четыре контрольные суммы", () => {
  const draft = initial();
  assert.deepEqual(
    [0, 1, 2].map((part) => calculate(sample, { ...draft, part })?.sum),
    [5790, 4890, 6090],
  );
  assert.equal(calculate(sample, { ...draft, mode: 1 })?.sum, 27790);
});
test("Границы тарифов и неверный ввод", () => {
  assert.equal(quote(sample, 1500, 0)?.base, 4800);
  assert.equal(quote(sample, 1501, 0)?.base, 5001);
  assert.equal(quote(sample, 0), null);
  assert.equal(quote(sample, numeric("Уточняйте")), null);
  assert.equal(numeric("От 1 500"), 1500);
});
test("Выкуп с ограничением износа", () => {
  const result = calculate(sample, {
    ...initial(),
    mode: 2,
    fault: { "0-0": true, "0-1": true },
  });
  assert.equal(result?.sum, 7500);
});
test("Старый заказ не назначается по инициалам", () => {
  const row = normalizeOrder(["", "Мышь", "Чистка", "", "готов", "М"]);
  assert.deepEqual(row.slice(4), ["Готово", "", ""]);
  assert.match(row[3], /М$/);
  assert.deepEqual(normalizeOrder(row), row);
});
test("Правка, фильтрация и удаление", () => {
  const rows = [["iPhone 11 Pro Max", "1500"]];
  assert.ok(!matches(rows[0].slice(0, 1), "iPhone 15 Pro Max"));
  const next = replaceRow(rows, -1, ["iPhone 15"]);
  assert.deepEqual(replaceRow(next, 0, null), rows);
  assert.equal(rows.length, 1);
});
test("Сохранение проверяет ревизию и отклоняет конфликт", async () => {
  const stub = {
    from() {
      return this;
    },
    update() {
      return this;
    },
    eq(k: string, v: number) {
      if (k === "rev") assert.equal(v, 4);
      return this;
    },
    select() {
      return { data: [], error: null };
    },
  };
  await assert.rejects(
    write(stub as unknown as SupabaseClient, 4, sample),
    /изменены/,
  );
});
test("Принимается только публичный ключ проекта", () => {
  assert.equal(valid("https://x.supabase.co", "sb_secret_example"), false);
  assert.equal(valid("https://x.supabase.co", "sb_publishable_example"), true);
});
