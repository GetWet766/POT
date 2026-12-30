"use client";
import { useEffect, useState } from "react";
import { positions } from "@/lib/access";
import { usePot } from "./workspace";
import { Editor, Add, Edit } from "./ui";
type Member = { uid: string; display_name: string | null; position: string };
export function Team() {
  const { db, userId, notify } = usePot();
  const [members, setMembers] = useState<Member[]>([]),
    [editing, edit] = useState<Member | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    db.from("pot_members")
      .select("uid,display_name,position")
      .order("display_name")
      .then(({ data, error }) => {
        if (active) {
          if (error) setError("Не удалось загрузить сотрудников");
          else setMembers(data);
        }
      });
    return () => {
      active = false;
    };
  }, [db]);
  async function change(values?: string[]) {
    if (!editing || editing.uid === userId)
      throw Error("Нельзя изменить собственный доступ");
    const isNew = !editing.uid;
    const uid = isNew ? values![0] : editing.uid;
    const payload = { display_name: values?.at(-2), position: values?.at(-1) };
    if (values && !payload.display_name) throw Error("Введите имя");
    const table = db.from("pot_members");
    const request = isNew
      ? table.insert({ uid, ...payload })
      : (values ? table.update(payload) : table.delete())
          .eq("uid", uid)
          .eq("position", editing.position);
    const { data, error } = await request
      .select("uid,display_name,position")
      .single();
    if (error || !data)
      throw Error(
        error?.code === "23505"
          ? "Аккаунт уже добавлен"
          : isNew
            ? "Проверьте UID из Supabase Authentication и права администратора."
            : "Проверьте права и обновите список сотрудников.",
      );
    setMembers((prev) => [
      ...(values ? [data] : []),
      ...prev.filter((m) => m.uid !== uid),
    ]);
    notify(values ? "Сотрудник сохранён" : "Доступ отозван");
  }
  return (
    <div className="card team">
      <header>
        <h2>Сотрудники</h2>
        <Add
          click={() =>
            edit({ uid: "", display_name: "", position: "Сотрудник" })
          }
        />
      </header>
      {error && <output>{error}</output>}
      {members.map((m) => (
        <div key={m.uid} className="row">
          <div>
            <b>{m.display_name || m.uid}</b>
            <small>
              {m.position}
              {m.uid === userId ? " · Вы" : ""}
            </small>
          </div>
          {m.uid !== userId && <Edit click={() => edit(m)} />}
        </div>
      ))}
      {editing && (
        <Editor
          title={editing.uid ? "Доступ сотрудника" : "Добавить сотрудника"}
          close={() => edit(null)}
          submit={change}
          remove={editing.uid ? () => change() : undefined}
        >
          {!editing.uid ? (
            <label>
              UID аккаунта из Supabase → Authentication → Users
              <input name="uid" required placeholder="UUID" />
            </label>
          ) : (
            <small>{editing.uid}</small>
          )}
          <label>
            Имя
            <input
              name="name"
              required
              defaultValue={editing.display_name || ""}
            />
          </label>
          <label>
            Должность
            <select
              name="position"
              defaultValue={
                positions.includes(editing.position)
                  ? editing.position
                  : accessAlias(editing.position)
              }
            >
              {positions.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          {editing.uid && (
            <p>
              Удаление отзывает доступ к POT и снимает назначение на заказы.
              Аккаунт в Supabase Auth сохраняется.
            </p>
          )}
        </Editor>
      )}
    </div>
  );
}
function accessAlias(role: string) {
  const t = role.trim().toLowerCase();
  return t === "администратор"
    ? "Админ"
    : positions.find((s) => s.toLowerCase() === t) || "Сотрудник";
}
