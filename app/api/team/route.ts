import { createClient } from "@supabase/supabase-js";
import { positions } from "@/lib/access";
export const runtime = "nodejs";
function fail(error: string, status: number) {
  return Response.json({ error }, { status });
}
export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim(),
    publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim(),
    key = process.env.SUPABASE_SECRET_KEY;
  const auth = request.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return fail("Требуется вход", 401);
  if (!url || !publishable || !key)
    return fail("Настройте SUPABASE_SECRET_KEY на сервере Vercel.", 503);
  const options = {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  };
  const caller = createClient(url, publishable, {
    ...options,
    global: { headers: { Authorization: auth } },
  });
  const {
    data: { user },
  } = await caller.auth.getUser(auth.slice(7));
  if (!user) return fail("Войдите заново", 401);
  const { data: member } = await caller
    .from("pot_members")
    .select("position")
    .eq("uid", user.id)
    .single();
  if (member?.position !== "Админ")
    return fail("Доступ только для администратора", 403);
  const input = await request.json().catch(() => null);
  if (
    typeof input?.email !== "string" ||
    !/^\S+@\S+\.\S+$/.test(input.email) ||
    typeof input.name !== "string" ||
    !input.name.trim() ||
    input.name.length > 80 ||
    !positions.includes(input.position)
  )
    return fail("Проверьте имя, адрес и должность", 400);
  const server = createClient(url, key, options);
  const { data, error } = await server.auth.admin.inviteUserByEmail(
    input.email,
  );
  if (error || !data.user)
    return fail(
      "Не удалось отправить приглашение. Проверьте адрес, лимит писем и наличие аккаунта.",
      400,
    );
  const { data: row, error: saveError } = await caller
    .from("pot_members")
    .insert({
      uid: data.user.id,
      position: input.position,
      display_name: input.name.trim(),
    })
    .select("uid,position,display_name")
    .single();
  if (saveError)
    return fail(
      "Приглашение отправлено. Завершите выдачу доступа по UID " + data.user.id,
      409,
    );
  return Response.json(row);
}
