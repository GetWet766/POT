import { prioritize } from "./branches";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Master } from "./model";
import {
  emptyRecords,
  mutation,
  tablesFor,
  type Change,
  type Records,
  type Table,
} from "./records";
export const configured = !!process.env.NEXT_PUBLIC_SUPABASE_URL;
export function valid(url: string, key: string) {
  return (
    /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) &&
    /^sb_publishable_[\w-]+$/.test(key)
  );
}
let client: SupabaseClient | undefined;
export function connect() {
  const url = (
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    localStorage.getItem("pot.project") ||
    ""
  )
    .trim()
    .replace(/\/$/, "");
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    localStorage.getItem("pot.key") ||
    "";
  if (!valid(url, key.trim())) return null;
  return (client ??= createClient(url, key.trim()));
}
export async function getMasters(db: SupabaseClient): Promise<Master[]> {
  const { data, error } = await db.rpc("pot_masters");
  if (error) throw Error("Не удалось получить список мастеров");
  return data || [];
}
export async function read(
  db: SupabaseClient,
  route: string,
  userId: string,
): Promise<Records> {
  const rows = emptyRecords();
  async function fetchTable(table: Table) {
    const size = 250;
    for (let from = 0; ;) {
      const { data, error } = await db
        .from(table)
        .select(table === "pot_orders" ? "*,pot_order_tasks(*)" : "*")
        .order("sort_order", { ascending: table !== "pot_shifts" })
        .range(from, from + size - 1);
      if (error)
        throw Error(
          "Проверьте доступ к " + table + " и установку схемы POT v6.",
        );
      if (!data.length) break;
      Object.assign(rows, { [table]: [...rows[table], ...data] });
      from += data.length;
      if (data.length < size) break;
    }
  }
  const tables = tablesFor(route);
  const [, { data: links, error: linkError }] = await Promise.all([
    Promise.all(tables.map(fetchTable)),
    tables.includes("pot_branches")
      ? db
          .from("pot_master_branches")
          .select("branch_id,priority")
          .eq("uid", userId)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (linkError)
    throw Error(
      "Не удалось загрузить привязки точек. Проверьте миграцию 004_master_branches.sql.",
    );
  rows.pot_branches = prioritize(rows.pot_branches, links || []);

  if (
    tablesFor(route).includes("pot_calculations") &&
    !rows.pot_calculations.some((r) => r.name === "laptopFees")
  )
    throw Error("Нет доступа к тарифам. Проверьте членство в POT и миграцию.");
  return rows;
}
export async function write(
  db: SupabaseClient,
  rows: Records,
  change: Change,
): Promise<Records> {
  const { table, target, values } = mutation(rows, change);
  const api = db.from(table);
  const op = target
    ? (values ? api.update(values) : api.delete())
        .eq("id", target.id)
        .eq("rev", target.rev)
    : api.insert(values!);
  const { data, error } = await op.select();
  if (error)
    throw Error(
      error.code === "23514"
        ? "Проверьте поля и должность выбранного мастера."
        : "Ошибка сохранения. Проверьте подключение и доступ.",
    );
  if (!data?.length)
    throw Error("Данные уже изменены. Скопируйте правки и обновите страницу.");
  const updated = target
    ? rows[table].flatMap((r) =>
        r.id !== target.id ? [r] : values ? [data[0]] : [],
      )
    : [data[0], ...rows[table]];
  return { ...rows, [table]: updated };
}
