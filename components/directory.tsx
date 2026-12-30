"use client";
import { useState } from "react";
import { usePot } from "./workspace";
import { Header, Editor, Find, Add, Edit } from "./ui";
import { matches } from "@/lib/model";
function Links({ text }: { text: string }) {
  return text.split(/(https?:\/\/[^\s]+)/g).map((t, i) =>
    i % 2 ? (
      <a key={i} href={t} target="_blank" rel="noopener noreferrer">
        Открыть ссылку ↗
      </a>
    ) : (
      t
    ),
  );
}
export function Directory({ contacts = false }: { contacts?: boolean }) {
  const { rights, data, save } = usePot();
  const [query, setQuery] = useState(""),
    [editing, edit] = useState<number | null>(null);
  const key = contacts ? "C" : "H",
    rows = data[key],
    fields = contacts
      ? ["Имя", "Назначение", "Адрес", "Телефон или ссылка"]
      : ["Название", "Содержание"];
  async function update(v: string[] | null) {
    if (v && (!v[0] || (!contacts && !v[1])))
      throw Error("Заполните обязательные поля");
    await save({ key, index: editing!, value: v });
    setQuery("");
  }
  const visible = rows
    .map((r, j) => ({ r, j }))
    .filter(({ r }) => matches(r, query));
  return (
    <>
      <Header title={contacts ? "Контакты" : "Справка"}>
        {rights.manager && <Add click={() => edit(-1)} />}
      </Header>
      <Find value={query} onChange={setQuery} />
      <div className={contacts ? "contacts" : ""}>
        {!visible.length && <p>Записей нет</p>}
        {visible.map(({ r, j }) =>
          contacts ? (
            <div key={j} className="card contact">
              <header>
                <h2>{r[0]}</h2>
                {rights.manager && <Edit click={() => edit(j)} />}
              </header>
              <p>{r[1]}</p>
              {r[2]}
              <p>
                {/^\+?[\d\s()-]+$/.test(r[3]) ? (
                  <a href={"tel:" + r[3]}>{r[3]}</a>
                ) : (
                  <Links text={r[3] || ""} />
                )}
              </p>
            </div>
          ) : (
            <details key={j} className="card">
              <summary>{r[0]}</summary>
              <article>
                <Links text={r[1]} />
              </article>
              {rights.manager && (
                <button className="soft" onClick={() => edit(j)}>
                  Изменить
                </button>
              )}
            </details>
          ),
        )}
      </div>
      {rights.manager && editing !== null && (
        <Editor
          title={editing < 0 ? "Новая запись" : "Изменить запись"}
          close={() => edit(null)}
          submit={update}
          remove={editing < 0 ? undefined : () => update(null)}
        >
          {fields.map((t, i) => (
            <label key={i}>
              {t}
              {!contacts && i === 1 ? (
                <textarea
                  name="value"
                  required
                  defaultValue={rows[editing]?.[i]}
                />
              ) : (
                <input
                  name="value"
                  required={!i}
                  defaultValue={rows[editing]?.[i]}
                />
              )}
            </label>
          ))}
        </Editor>
      )}
    </>
  );
}
