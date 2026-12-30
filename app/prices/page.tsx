"use client";
import { useState } from "react";
import {
  Clock3,
  ArrowUpRight,
  Layers,
  BookOpen,
  Smartphone,
  Tag,
  Check,
  Copy,
} from "lucide-react";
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
  const [limit, more] = useState(40);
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
      <div className="pricebar">
        {["Переклей MOS LCD", "Прайс сервиса"].map((t, i) => (
          <button
            key={i}
            className={tab === i ? "current" : ""}
            onClick={() => {
              setTab(i);
              clear();
              more(40);
            }}
          >
            {i ? <BookOpen /> : <Layers />}
            <span>
              {t}
              <small>{i ? "Работы и товары" : "С наценкой для клиента"}</small>
            </span>
            {tab === i && <Check />}
          </button>
        ))}
      </div>
      <div className="tools">
        <Find
          value={query}
          onChange={(v) => {
            setQuery(v);
            more(40);
          }}
        />
        <span className="count">
          {visible.length} из {rows.length}
        </span>
      </div>
      <div className="chips">
        {["", ...groups].map((t) => (
          <button
            key={t}
            className={filter === t ? "chosen" : ""}
            onClick={() => {
              setFilter(t);
              more(40);
            }}
          >
            {t || (tab ? "Все категории" : "Все марки")}
          </button>
        ))}
      </div>
      {!tab && (
        <p className="timing">
          <Clock3 />
          Сроки узнавать в группе
        </p>
      )}
      {!visible.length && <p>Записей нет</p>}
      <div className="catalog">
        {visible.slice(0, limit).map(({ r, j }) => {
          const model = tab ? r[1] : r[2],
            job = tab ? r[0] : r[3],
            notes = tab ? r[3] : r[5],
            price = tab ? r[2] : r[4],
            q = tab ? null : quote(data, numeric(price)),
            prefix = /^от/i.test(price) ? "от " : "";
          return (
            <div key={j} className="rate">
              <header>
                <i className="symbol">{tab ? <Tag /> : <Smartphone />}</i>
                <span>
                  <small>{job}</small>
                  <b>{model}</b>
                </span>
                {rights.admin && <Edit click={() => edit(j)} />}
              </header>
              {notes && <small>{notes}</small>}
              {tab ? (
                <div className="localprice">
                  {/^-?\d+$/.test(price) ? money(+price) : price}
                </div>
              ) : (
                <div className="comparison">
                  <div>
                    <small>MOS LCD</small>
                    {q ? prefix + money(numeric(price)) : price}
                  </div>
                  {q ? (
                    <button title="Перейти к расчёту" onClick={() => select(r)}>
                      <div>
                        <small>Клиенту</small>
                        {prefix + money(q.total)}
                      </div>
                      <ArrowUpRight />
                    </button>
                  ) : (
                    <span>По запросу</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {visible.length > limit && (
        <button className="primary more" onClick={() => more(limit + 40)}>
          Показать ещё {Math.min(40, visible.length - limit)}
        </button>
      )}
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
