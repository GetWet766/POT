"use client";
import { useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Monitor,
  Smartphone,
  Tablet,
  Laptop,
  Phone,
  Boxes,
  MapPin,
  Truck,
  Headphones,
  Layers,
  Mail,
  MessageCircle,
} from "lucide-react";
import { usePot } from "./workspace";
import { Header, Editor, Find, Add, Edit } from "./ui";
import { matches } from "@/lib/model";
import Link from "next/link";
const categories = ["ПК", "Телефоны", "Планшеты", "Ноутбуки"];
function Action({ text }: { text: string }) {
  const url = text.replace(/[),.]+$/, "");
  if (/^https?:\/\//i.test(url)) {
    try {
      const host = new URL(url).hostname.replace(/^www\./, "");
      return (
        <a
          className="actionlink"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {host.includes("mems")
            ? "В MEMS"
            : host.includes("moba")
              ? "В MOBA"
              : host.includes("xn--")
                ? "На сайт"
                : host}
          <ArrowUpRight />
        </a>
      );
    } catch {}
  }
  if (/^\+?[\d\s()-]{6,}$/.test(text))
    return (
      <a className="actionlink" href={"tel:" + text.replace(/[^+\d]/g, "")}>
        <Phone />
        {text}
      </a>
    );
  if (/^@[a-zA-Z0-9_]+$/.test(text))
    return (
      <a className="actionlink" href={"https://t.me/" + text.slice(1)}>
        <MessageCircle />
        {text}
      </a>
    );
  if (/^\S+@\S+\.\S+$/.test(text))
    return (
      <a className="actionlink" href={"mailto:" + text}>
        <Mail />
        {text}
      </a>
    );
  return <>{text}</>;
}
function Text({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/(https?:\/\/[^\s]+|@[a-zA-Z0-9_]+)/g)
        .map((t, i) => (i % 2 ? <Action text={t} key={i} /> : t))}
    </>
  );
}
function topic(t: string) {
  if (/достав/i.test(t)) return ["Логистика", Truck] as const;
  if (/iphone|android/i.test(t)) return ["Запчасти", Smartphone] as const;
  if (/выкуп/i.test(t)) return ["Приёмка", Boxes] as const;
  return ["Ремонт", Layers] as const;
}
export function Directory({ contacts = false }: { contacts?: boolean }) {
  const { rights, data, save } = usePot();
  const [query, search] = useState(""),
    [editing, edit] = useState<number | null>(null),
    [filter, set] = useState(contacts ? "Телефоны" : ""),
    [article, open] = useState(0);
  const key = contacts ? "C" : "H",
    rows = data[key],
    fields = contacts
      ? [
          "Имя или организация",
          "Назначение",
          "Адрес",
          "Телефон, @ник, почта или ссылка",
        ]
      : ["Название", "Содержание"];
  async function update(v: string[] | null) {
    if (v && (!v[0] || (!contacts && !v[1]) || (contacts && v.length < 5)))
      throw Error("Заполните обязательные поля и выберите категорию");
    await save({ key, index: editing!, value: v });
    search("");
    if (contacts && v) set(v[4]);
    else if (!contacts) {
      set("");
      open(editing! < 0 ? 0 : editing!);
    }
  }
  const visible = rows
    .map((r, j) => ({ r, j }))
    .filter(
      ({ r }) =>
        matches(r, query) &&
        (!filter ||
          (contacts ? r.slice(4).includes(filter) : topic(r[0])[0] === filter)),
    );
  const current = visible.find((v) => v.j === article) || visible[0];
  return (
    <>
      <Header title={contacts ? "Контакты" : "Справка"}>
        {rights.manager && <Add click={() => edit(-1)} />}
      </Header>
      <div className="tools">
        <Find value={query} onChange={search} />
      </div>
      <div className="chips">
        {(contacts
          ? categories
          : ["", ...new Set(rows.map((r) => topic(r[0])[0]))]
        ).map((t, i) => {
          const Icon = contacts
            ? [Monitor, Smartphone, Tablet, Laptop][i]
            : null;
          return (
            <button
              key={i}
              className={filter === t ? "chosen" : ""}
              onClick={() => set(t)}
            >
              {Icon && <Icon />}
              {t || "Все темы"}
            </button>
          );
        })}
      </div>
      {!visible.length ? (
        <p>Ничего не найдено</p>
      ) : contacts ? (
        <div className="contacts">
          {visible.map(({ r, j }) => (
            <div key={j} className="card contact">
              <header>
                <i className="symbol">
                  <Headphones />
                </i>
                {rights.manager && <Edit click={() => edit(j)} />}
              </header>
              <h2>{r[0]}</h2>
              <small>{r[1]}</small>
              {r[2] && (
                <p>
                  <MapPin />
                  {r[2]}
                </p>
              )}
              {r[3] ? <Action text={r[3]} /> : <small>Контакт не указан</small>}
            </div>
          ))}
        </div>
      ) : (
        <div className="handbook">
          <div className="topics">
            {visible.map(({ r, j }) => {
              const [section, Icon] = topic(r[0]);
              return (
                <button
                  className={"pref " + (j === current.j ? "current" : "")}
                  key={j}
                  onClick={() => {
                    open(j);
                    if (window.innerWidth <= 760)
                      document
                        .getElementById("reading")
                        ?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  <Icon />
                  <span>
                    <small>{section}</small>
                    {r[0]}
                  </span>
                  <ChevronRight />
                </button>
              );
            })}
          </div>
          <div className="card reading" id="reading">
            <header>
              <small>
                <BookOpen /> {topic(current.r[0])[0]}
              </small>
              {rights.manager && <Edit click={() => edit(current.j)} />}
            </header>
            <h2>{current.r[0]}</h2>
            {current.r[1].split(/\n\s*\n/).map((part, i) => (
              <section key={i}>
                {part.split("\n").map((line, j) => (
                  <div
                    className={line.includes("http") ? "resource" : ""}
                    key={j}
                  >
                    <Text text={line} />
                  </div>
                ))}
              </section>
            ))}
            <Link className="actionlink" href="/prices">
              К прайсу
              <ChevronRight />
            </Link>
          </div>
        </div>
      )}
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
          {contacts && (
            <fieldset>
              <legend>Категории</legend>
              {categories.map((t) => (
                <label className="check" key={t}>
                  <input
                    type="checkbox"
                    name="category"
                    value={t}
                    defaultChecked={
                      editing < 0
                        ? t === filter
                        : rows[editing].slice(4).includes(t)
                    }
                  />
                  {t}
                </label>
              ))}
            </fieldset>
          )}
        </Editor>
      )}
    </>
  );
}
