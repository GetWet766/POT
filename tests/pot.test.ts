import test from "node:test";
import assert from "node:assert/strict";
import { calculate, initial, quote, numeric } from "../lib/calculation";
import { matches, type Workbook } from "../lib/model";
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
import { emptyRecords, mutation, toView, tablesFor } from "../lib/records";
test("Прайс не ищет модели по стоимости", () =>
  assert.ok(!matches(["iPhone 11 Pro Max"], "iPhone 15 Pro Max")));
test("Калькулятор не запрашивает заказы", () =>
  assert.deepEqual(tablesFor("/"), ["pot_calculations"]));
import { cleanJob, devices } from "../lib/catalog";
import { types } from "../lib/calculation";
test("Названия устройств и работ", () => {
  assert.ok(devices.Геймпад.includes("DualShock 4"));
  assert.equal(cleanJob("1 стика"), "Замена стиков (1 шт)");
  assert.equal(cleanJob("2 стика"), "Замена стиков (2 шт)");
});
test("Независимые тарифы ноутбуков и прочего", () => {
  const d = initial(),
    data = { ...sample, T: { ...sample.T }, laptopFees: [...sample.F] };
  for (const [j, k] of [2, 0, 1, 2, 2].entries()) {
    data.T[types[j + 4]] = structuredClone(sample.T[types[k]]);
    d.cost[j + 7] = d.cost[k];
    assert.equal(
      calculate(data, { ...d, mode: j ? 3 : 0, laptop: j - 1, part: 3 })?.sum,
      calculate(sample, { ...d, part: k })?.sum,
    );
  }
  data.laptopFees[6] += 100;
  assert.equal(calculate(data, { ...d, mode: 3 })?.sum, 5890);
  assert.equal(calculate(data, d)?.sum, 5790);
});
test("Сохранение проверяет ID и версию конкретной строки", async () => {
  const rows = emptyRecords();
  rows.pot_articles.push({
    id: "article",
    rev: 4,
    title: "Название",
    content: "Текст",
  });
  const filters: Record<string, unknown> = {};
  const stub = {
    from(t: string) {
      assert.equal(t, "pot_articles");
      return this;
    },
    update(data: unknown) {
      assert.deepEqual(data, { title: "A", content: "B" });
      return this;
    },
    eq(k: string, v: unknown) {
      filters[k] = v;
      return this;
    },
    select() {
      return { data: [], error: null };
    },
  };
  await assert.rejects(
    write(stub as unknown as SupabaseClient, rows, {
      key: "H",
      index: 0,
      value: ["A", "B"],
    }),
    /изменены/,
  );
  assert.deepEqual(filters, { id: "article", rev: 4 });
});
test("Смена изменяет только выбранный день", () => {
  const rows = emptyRecords();
  for (const day of [1, 2])
    rows.pot_shifts.push({
      id: String(day),
      rev: 1,
      month_label: "Январь",
      employee: "А",
      branch: "Б",
      day_no: day,
      state: 0,
    });
  assert.deepEqual(toView(rows).S["Январь"][0][2], [0, 0]);
  assert.equal(
    mutation(rows, {
      key: "S",
      month: "Январь",
      branch: "Б",
      employee: "А",
      day: 2,
      state: 1,
    }).target?.id,
    "2",
  );
});
test("Принимается только публичный ключ проекта", () => {
  assert.equal(valid("https://x.supabase.co", "sb_secret_example"), false);
  assert.equal(valid("https://x.supabase.co", "sb_publishable_example"), true);
});
import { access, canSave } from "../lib/access";
test("Мастер меняет чужие и неназначенные заказы", () => {
  for (const uid of ["other", ""])
    assert.ok(
      canSave("Мастер", {
        key: "O",
        group: "g",
        index: 0,
        value: ["", "", "", "", "", "", uid],
      }),
    );
  assert.equal(
    canSave("Мастер", { key: "O", group: "g", index: 0, value: null }),
    false,
  );
});
test("Разграничение прав сотрудников", () => {
  assert.equal(access("Сотрудник").orders, false);
  assert.equal(access("Мастер").manager, false);
  assert.equal(access("Менеджер").manager, true);
  assert.equal(access("Менеджер").admin, false);
  assert.equal(access("Администратор").admin, true);
  assert.equal(access("Админ").admin, true);
});
import { prioritize } from "../lib/branches";
test("Основная точка первая, остальные доступны", () => {
  const all = [{ id: "A" }, { id: "B" }, { id: "C" }];
  assert.deepEqual(prioritize(all, []), all);
  assert.deepEqual(
    prioritize(all, [
      { branch_id: "B", priority: 2 },
      { branch_id: "C", priority: 1 },
    ]),
    [{ id: "C", priority: 1 }, { id: "B", priority: 2 }, { id: "A" }],
  );
});
