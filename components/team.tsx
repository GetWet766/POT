"use client";
import { useEffect, useState } from "react";
import { positions } from "@/lib/access";
import { usePot } from "./workspace";
import { Editor, Add, Edit } from "./ui";
import { orderedIds, type Assignment } from "@/lib/branches";
type Member = {
  pot_master_branches: Assignment[];
  uid: string;
  display_name: string | null;
  position: string | null;
};
export function Team() {
  const { db, userId, notify, records } = usePot();
  const branches = records.pot_branches;
  const [assigned, assign] = useState<string[]>([]),
    [role, setRole] = useState("Мастер");
  function start(m: Member) {
    assign(orderedIds(m.pot_master_branches));
    setRole(accessAlias(m.position || ""));
    edit(m);
  }
  const [invite, inviting] = useState(true);
  const [members, setMembers] = useState<Member[]>([]),
    [editing, edit] = useState<Member | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    db.from("pot_members")
      .select(
        "uid,display_name,position,pot_master_branches(branch_id,priority)",
      )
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
    const payload = { display_name: values?.at(-2) || "", position: role };
    const ids = role === "Мастер" ? assigned : [];
    const links = ids.map((branch_id, i) => ({ branch_id, priority: i + 1 }));
    if (values && !payload.display_name) throw Error("Введите имя");
    if (isNew && invite) {
      const {
        data: { session },
      } = await db.auth.getSession();
      if (!session) throw Error("Войдите заново");
      const response = await fetch("/api/team", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + session.access_token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: payload.display_name,
          email: uid,
          position: payload.position,
          branches: ids,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.uid)
        throw Error(
          result?.error || "Приглашения доступны в серверной версии Vercel.",
        );
      setMembers((prev) => [
        { ...result, pot_master_branches: links },
        ...prev,
      ]);
      notify("Приглашение отправлено");
      return;
    }
    if (values) {
      const { error } = await db.rpc("pot_save_member", {
        p_uid: uid,
        p_name: payload.display_name,
        p_position: role,
        p_new: isNew,
        p_previous_position: editing.position,
        p_previous: orderedIds(editing.pot_master_branches),
        p_branches: ids,
      });
      if (error)
        throw Error(
          error.code === "23505"
            ? "Аккаунт уже добавлен"
            : error.code === "40001"
              ? "Назначения изменились. Обновите список команды."
              : "Не удалось сохранить. Проверьте UID, точки и права администратора.",
        );
    } else {
      const request = db.from("pot_members").delete().eq("uid", uid);
      if (editing.position) request.eq("position", editing.position);
      else request.is("position", null);
      const { error } = await request.select("uid").single();
      if (error) throw Error("Проверьте права и обновите список сотрудников.");
    }
    const data = { uid, ...payload, pot_master_branches: links };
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
            start({
              uid: "",
              display_name: "",
              position: "Мастер",
              pot_master_branches: [],
            })
          }
        />
      </header>
      {error && <output>{error}</output>}
      {members.map((m) => (
        <div key={m.uid} className="row">
          <div>
            <b>{m.display_name || m.uid}</b>
            <small>
              {m.position || "Нет доступа"}
              {m.uid === userId ? " · Вы" : ""}
            </small>
            {m.position === "Мастер" && (
              <small>
                {orderedIds(m.pot_master_branches)
                  .map(
                    (id, i) =>
                      (branches.find((b) => b.id === id)?.name || "—") +
                      (i === 0 ? " (основная)" : ""),
                  )
                  .join(", ") || "Без привязки"}
              </small>
            )}
          </div>
          {m.uid !== userId && <Edit click={() => start(m)} />}
        </div>
      ))}
      {editing && (
        <Editor
          title={editing.uid ? "Доступ сотрудника" : "Регистрация"}
          close={() => edit(null)}
          submit={change}
          remove={editing.uid ? () => change() : undefined}
        >
          {!editing.uid ? (
            <>
              <div className="tabs">
                <button
                  className={invite ? "on" : ""}
                  type="button"
                  onClick={() => inviting(true)}
                >
                  По почте
                </button>
                <button
                  type="button"
                  className={!invite ? "on" : ""}
                  onClick={() => inviting(false)}
                >
                  По UID
                </button>
              </div>
              <label>
                {invite
                  ? "Почта для приглашения"
                  : "UID существующего аккаунта"}
                <input
                  key={String(invite)}
                  name="uid"
                  required
                  type={invite ? "email" : "text"}
                  placeholder={invite ? "name@example.com" : "UUID"}
                />
              </label>
              {invite && (
                <small>
                  Создадим аккаунт и отправим ссылку для входа. Пароль задаётся
                  в профиле.
                </small>
              )}
            </>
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
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              {positions.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          {role === "Мастер" && (
            <fieldset>
              <legend>Точки мастера</legend>
              <small>
                {branches.length
                  ? "Можно отметить несколько. Остальные точки тоже доступны."
                  : "Сначала добавьте точки в настройках."}
              </small>
              {branches.map((b) => (
                <label className="check" key={b.id}>
                  <input
                    type="checkbox"
                    checked={assigned.includes(b.id)}
                    onChange={(e) =>
                      assign(
                        e.target.checked
                          ? [...assigned, b.id]
                          : assigned.filter((id) => id !== b.id),
                      )
                    }
                  />
                  {b.name}
                </label>
              ))}
              {assigned.length > 1 && (
                <label>
                  Основная точка
                  <select
                    value={assigned[0]}
                    onChange={(e) =>
                      assign([
                        e.target.value,
                        ...assigned.filter((id) => id !== e.target.value),
                      ])
                    }
                  >
                    {branches
                      .filter((b) => assigned.includes(b.id))
                      .map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                  </select>
                </label>
              )}
            </fieldset>
          )}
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
    : positions.find((s) => s.toLowerCase() === t) || "Мастер";
}
