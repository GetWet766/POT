"use client";
import { useEffect, useState } from "react";
import { KeyRound, Mail, PenLine, ChevronRight } from "lucide-react";
import { Editor } from "./ui";
import { usePot } from "./workspace";
export function Profile() {
  const { db, userId, rights, notify } = usePot();
  const [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [panel, set] = useState(0),
    [message, info] = useState("");
  useEffect(() => {
    db.from("pot_members")
      .select("display_name")
      .eq("uid", userId)
      .single()
      .then(({ data }) => setName(data?.display_name || ""));
    db.auth.getUser().then(({ data }) => setEmail(data.user?.email || ""));
  }, [db, userId]);
  async function change([v, confirm]: string[]) {
    if (panel === 1) {
      const { error } = await db.rpc("pot_rename_me", { new_name: v });
      if (error) throw Error("Не удалось сохранить имя");
      setName(v);
      notify("Имя сохранено");
      return;
    }
    if (panel === 3 && v !== confirm) throw Error("Пароли не совпадают");
    const { data, error } = await db.auth.updateUser(
      panel === 2 ? { email: v } : { password: v },
    );
    if (error) throw Error("Не удалось обновить профиль. " + error.message);
    if (data.user?.email) setEmail(data.user.email);
    info(
      panel === 2
        ? "Проверьте почту и подтвердите изменение адреса."
        : "Пароль обновлён",
    );
  }
  const titles = ["", "Имя", "Электронная почта", "Новый пароль"];
  return (
    <>
      <div className="card account">
        <div className="identity">
          <b>{(name || email || "P").slice(0, 1).toUpperCase()}</b>
          <div>
            <h2>{name || "Мой профиль"}</h2>
            <small>
              {rights.admin ? "Админ" : rights.manager ? "Менеджер" : "Мастер"}
            </small>
          </div>
        </div>
        {[PenLine, Mail, KeyRound].map((Icon, i) => (
          <button className="pref" key={i} onClick={() => set(i + 1)}>
            <Icon />
            <span>
              {titles[i + 1]}
              <small>{[name, email, "Изменить пароль"][i]}</small>
            </span>
            <ChevronRight />
          </button>
        ))}
        {message && <p>{message}</p>}
      </div>
      {!!panel && (
        <Editor title={titles[panel]} close={() => set(0)} submit={change}>
          <label>
            {titles[panel]}
            <input
              name="value"
              type={panel === 3 ? "password" : panel === 2 ? "email" : "text"}
              autoComplete={panel === 3 ? "new-password" : "off"}
              required
              minLength={panel === 3 ? 8 : 1}
              maxLength={panel === 1 ? 80 : 254}
              defaultValue={panel === 1 ? name : panel === 2 ? email : ""}
            />
          </label>
          {panel === 3 && (
            <label>
              Повторите пароль
              <input
                name="confirm"
                required
                type="password"
                autoComplete="new-password"
              />
            </label>
          )}
        </Editor>
      )}
    </>
  );
}
