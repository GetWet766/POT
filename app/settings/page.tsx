"use client";
import { Profile } from "@/components/profile";
import { Locations } from "@/components/locations";
import {
  UserRound,
  Users,
  MapPin,
  Calculator,
  ChevronRight,
  History,
} from "lucide-react";
import Link from "next/link";
import { Team } from "@/components/team";
import { useState } from "react";
import { Download, LogOut, SlidersHorizontal } from "lucide-react";
import { usePot } from "@/components/workspace";
import { Header, Editor } from "@/components/ui";
import { types, extras } from "@/lib/calculation";
import type { Rule } from "@/lib/model";
const panels = [
  ...types,
  "Доплаты, округление и выкуп",
  "Износ устройства",
  "Ноутбуки · Доплаты и округление",
];
const labels = [
  ...extras.map((t) => t + ", %"),
  "Аутсорс, %",
  "Корректировка аутсорса, ₽",
  "Шаг округления, ₽",
  "Добавить после округления, ₽",
  "Вычет при выкупе, %",
  "Резерв при выкупе, %",
  "Расходы на продажу, ₽",
  "Без ремонта, ₽",
  "С разницы, %",
  "От продажи, %",
];
function field(v: number, min = 0) {
  return (
    <input
      type="number"
      step="any"
      min={min}
      name="value"
      required
      defaultValue={v}
    />
  );
}
export default function Settings() {
  const { rights, data, save, install, logout } = usePot();
  const [section, choose] = useState(0);
  const [panel, setPanel] = useState(-1);
  const name = types[panel],
    rules = data.T[name];
  async function submit(v: string[]) {
    const wear = structuredClone(data.B);
    if (rules) {
      const updated = rules.map((_, j): Rule => [
        +v[3 * j],
        +v[3 * j + 1],
        v[3 * j + 2] === "Фикс" ? "Фикс" : "Коэф",
      ]);
      if (
        updated.some(([limit], i) => i && limit <= updated[i - 1][0]) ||
        updated.at(-1)![0] < 999999
      )
        throw Error("Границы должны расти до 999999 или выше");
      return save({ key: "formula", name, value: updated });
    } else if (panel === 9)
      return save({ key: "formula", name: "fees", value: v.map(Number) });
    else if (panel === 11) {
      const next = [...data.laptopFees!];
      [0, 1, 2, 5, 6].forEach((j, i) => (next[j] = +v[i]));
      return save({ key: "formula", name: "laptopFees", value: next });
    } else
      for (const row of wear) {
        row[2] = Number(v.shift());
        for (const item of row[1]) item[1] = Number(v.shift());
      }
    await save({ key: "formula", name: "wear", value: wear });
  }
  return (
    <>
      <Header title="Настройки" />
      <div className="prefs">
        <div className="card prefnav">
          {[UserRound, MapPin, Users, Calculator].map(
            (Icon, i) =>
              (i === 0 || (i === 1 && rights.manager) || rights.admin) && (
                <button
                  key={i}
                  onClick={() => choose(i)}
                  className={section === i ? "pref current" : "pref"}
                >
                  <Icon />
                  <span>
                    {["Профиль", "Точки и юрлица", "Команда", "Тарифы"][i]}
                  </span>
                  <ChevronRight />
                </button>
              ),
          )}
          <Link className="pref" href="/changes">
            <History />
            <span>Что нового</span>
            <ChevronRight />
          </Link>
          <button className="pref" onClick={install}>
            <Download />
            Установить POT
          </button>
          <button className="pref" onClick={logout}>
            <LogOut />
            Выйти
          </button>
        </div>
        <section>
          {section === 0 ? (
            <Profile />
          ) : section === 1 ? (
            <Locations />
          ) : section === 2 && rights.admin ? (
            <Team />
          ) : (
            rights.admin && (
              <>
                {[
                  [0, 1, 2, 4, 3, 9, 10],
                  [5, 6, 7, 8, 11],
                ].map((list, i) => (
                  <div className="card team" key={i}>
                    <h2>{i ? "Ноутбуки" : "Телефоны и выкуп"}</h2>
                    {list.map((k) => (
                      <button
                        className="pref"
                        key={k}
                        onClick={() => setPanel(k)}
                      >
                        <SlidersHorizontal />
                        <span>{panels[k].replace(/^Ноутбук[и]? · /, "")}</span>
                        <ChevronRight />
                      </button>
                    ))}
                  </div>
                ))}
              </>
            )
          )}
        </section>
      </div>
      {rights.admin && panel >= 0 && (
        <Editor
          title={panels[panel]}
          close={() => setPanel(-1)}
          submit={submit}
        >
          {rules ? (
            <>
              <p>
                До указанной суммы включительно. Фикс прибавляется, коэффициент
                умножает стоимость.
              </p>
              <div className="rule">
                До, ₽<span>Наценка</span>Тип
              </div>
              {rules.map(([u, v, t], i) => (
                <div className="rule" key={i}>
                  {field(u, 1)}
                  {field(v, 0.01)}
                  <select name="type" defaultValue={t}>
                    <option>Фикс</option>
                    <option>Коэф</option>
                  </select>
                </div>
              ))}
            </>
          ) : panel === 11 ? (
            [0, 1, 2, 5, 6].map((k) => (
              <label key={k}>
                {labels[k]}
                {field(data.laptopFees![k], k === 5 ? 1 : 0)}
              </label>
            ))
          ) : panel === 9 ? (
            labels.map((t, i) => (
              <label key={i}>
                {t}
                {field(data.F[i], i === 4 ? -999999 : i === 5 ? 1 : 0)}
              </label>
            ))
          ) : (
            data.B.map(([t, b, c], i) => (
              <div key={i}>
                <h3>{t}</h3>
                <label>Предел, %{field(c)}</label>
                {b.map(([name, p], j) => (
                  <label key={j}>
                    {name}
                    {field(p)}
                  </label>
                ))}
              </div>
            ))
          )}
        </Editor>
      )}
    </>
  );
}
