import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { normalize, type Snapshot, type Workbook, type Master } from "./model";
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
  ).replace(/\/$/, "");
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || localStorage.getItem("pot.key") || "";
  if (!valid(url, key)) return null;
  return (client ??= createClient(url, key));
}
export async function read(db: SupabaseClient) {
  const { data, error } = await db
    .from("pot")
    .select("rev,body")
    .eq("id", 1)
    .single();
  if (error || !data)
    throw Error(
      "Не удалось открыть POT. Проверьте доступ сотрудника и подключение.",
    );
  return { body: normalize(data.body), rev: Number(data.rev) };
}
export async function write(
  db: SupabaseClient,
  rev: number,
  body: Workbook,
): Promise<Snapshot> {
  const { data, error } = await db
    .from("pot")
    .update({ body, rev: rev + 1 })
    .eq("id", 1)
    .eq("rev", rev)
    .select("rev");
  if (error) throw Error("Ошибка сохранения. Проверьте подключение и доступ.");
  if (!data.length)
    throw Error("Данные уже изменены. Скопируйте правки и обновите страницу.");
  return { body, rev: rev + 1 };
}
export async function getMasters(db: SupabaseClient): Promise<Master[]> {
  const { data, error } = await db.rpc("pot_masters");
  if (error) throw Error("Не удалось получить список мастеров");
  return data || [];
}
