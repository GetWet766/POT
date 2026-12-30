"use client";
import { useState } from "react";
import { Clock3 } from "lucide-react";
import { useRouter } from "next/navigation";
import { usePot } from "@/components/workspace";
import { Header, Editor, Tabs, Add, Edit, Find } from "@/components/ui";
import { matches } from "@/lib/model";
import { numeric, money, quote } from "@/lib/calculation";
export default function Prices() {
  const { rights, data, save, setDraft } = usePot(),
    router = useRouter();
  const [tab, setTab] = useState(0),
    [filter, setFilter] = useState(""),
    [query, setQuery] = useState(""),
    [editing, edit] = useState<number | null>(null);
  const key = tab ? "L" : "P",
    rows = data[key],
    offset = tab ? 0 : 1;
  const groups = [...new Set(rows.map((r) => r[offset]))];
  const labels = tab
    ? ["Категория", "Услуга или товар", "Цена в ₽ или правило", "Примечание"]
    : ["Марка", "Модель", "Работа", "Стоимость MOS LCD, ₽", "Условия"];
  function clear() {
    setFilter("");
    setQuery("");
  }
  async function update(v: string[] | null) {
    if (v) {
      if (v.slice(0, -1).some((t) => !t))
        throw Error("Заполните обязательные поля");
      if (!tab) {
        const p = v[3];
        if (
          p !== "Уточняйте" &&
          (!/^(от\s*)?\d+$/i.test(p.replace(/\s/g, "")) ||
            !quote(data, numeric(p)))
        )
          throw Error("Введите цену, «От 2000» или «Уточняйте»");
        v = ["Переклей", ...v];
      }
    }
    await save({ key, index: editing!, value: v });
    clear();
  }
  function select(r: string[]) {
    setDraft((x) => {
      const cost = [...x.cost];
      cost[3] = String(numeric(r[4]));
      return {
        ...x,
        cost,
        mode: 1,
        source: r[2] + " · " + r[3] + " · " + r[4] + " ₽",
      };
    });
    router.push("/");
  }
  const visible = rows
    .map((r, j) => ({ r, j }))
    .filter(
      ({ r }) =>
        (tab || r[0] === "Переклей") &&
        (!filter || r[offset] === filter) &&
        matches(tab ? r : r.slice(0, 4), query),
    );
  return (
    <>
      <Header title="Прайс-лист">
        {rights.admin && <Add click={() => edit(-1)} />}
      </Header>
      <Tabs
        labels={["MOS LCD · Переклей", "Из справки"]}
        index={tab}
        change={(i) => {
          setTab(i);
          clear();
        }}
      />
      <div className="tools">
        <Find value={query} onChange={setQuery} />
        <select
          aria-label="Категория"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">{tab ? "Все категории" : "Все марки"}</option>
          {groups.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
      </div>
      {!tab && (
        <>
          <div className="notice">
            <Clock3 />
            Сроки узнавать в группе
          </div>
          <div className="line heading">
            <span>Модель и работа</span>
            <span>MOS LCD</span>
            <span>Клиенту</span>
          </div>
        </>
      )}
      {!visible.length && <p>Записей нет</p>}
      {visible.map(({ r, j }) => {
        if (tab)
          return (
            <div className="order" key={j}>
              <div>
                <small>{r[0]}</small>
                <b>{r[1]}</b>
                <small>{r[3]}</small>
              </div>
              <b className="tariff">
                {/^-?\d+$/.test(r[2]) ? money(+r[2]) : r[2]}
              </b>
              {rights.admin && <Edit click={() => edit(j)} />}
            </div>
          );
        const [, , model, job, p, extra] = r,
          q = quote(data, numeric(p)),
          prefix = /^от/i.test(p) ? "от " : "";
        return (
          <div key={j} className="line">
            <div>
              <b>{model}</b>
              <small>
                {job}
                {extra && " · " + extra}
              </small>
            </div>
            <span>{q ? prefix + money(numeric(p)) : p}</span>
            {q ? (
              <button className="link" onClick={() => select(r)}>
                {prefix + money(q.total)}
              </button>
            ) : (
              <span>По запросу</span>
            )}
            {rights.admin && <Edit click={() => edit(j)} />}
          </div>
        );
      })}
      {rights.admin && editing !== null && (
        <Editor
          title={editing < 0 ? "Добавить позицию" : "Изменить позицию"}
          close={() => edit(null)}
          submit={update}
          remove={editing < 0 ? undefined : () => update(null)}
        >
          {labels.map((t, i) => (
            <label key={t}>
              {t}
              <input
                name="field"
                list={i === 0 ? "groups" : undefined}
                required={i < labels.length - 1}
                defaultValue={
                  rows[editing]?.[i + offset] ?? (i === 0 ? filter : "")
                }
              />
            </label>
          ))}
          <datalist id="groups">
            {groups.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </datalist>
        </Editor>
      )}
    </>
  );
}
