"use client";
import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { usePot } from "@/components/workspace";
import { Header, Editor, Find, Add, Edit } from "@/components/ui";
import { getMasters } from "@/lib/database";
import { matches, stages, type Master } from "@/lib/model";
function today() {
  const d = new Date();
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
function OrderEditor({
  row,
  masters,
  warning,
  close,
  update,
}: {
  row?: string[];
  masters: Master[];
  warning: string;
  close: () => void;
  update: (v: string[] | null) => Promise<void>;
}) {
  const { rights, data } = usePot();
  const [date, device, work, comment, status, previous, uid] = row || [
    "",
    "",
    "",
    "",
    "Новый",
    "",
    "",
  ];
  const [jobs, setJobs] = useState(work.split("\n"));
  const all = Object.values(data.O).flat();
  const devices = new Set([
    ...all.map((r) => r[1]),
    ...data.P.map((r) => r[2]),
    "Ноутбук",
    "ПК",
    "PS5",
    "DualSense",
    "Клавиатура",
    "Наушники",
    "Мышь",
  ]);
  const suggestions = new Set([
    "Диагностика",
    "Замена дисплея",
    "Замена аккумулятора",
    "Переклей стекла",
    "Замена шлейфа",
    "Замена кабеля",
    "Пайка",
    "Чистка",
    ...data.L.filter(
      (x) =>
        !["Доставка", "Скидки", "Доплаты", "Стекло", "Плёнка"].includes(x[0]),
    ).map((x) => x[1]),
    ...all.flatMap((x) => x[2].split("\n")).filter(Boolean),
  ]);
  async function submit([day, state, model, id, note]: string[]) {
    const tasks = jobs.map((t) => t.trim()).filter(Boolean);
    if (!model || (!tasks.length && !row))
      throw Error("Укажите устройство и работу");
    await update([
      day.split("-").reverse().join("."),
      model,
      tasks.join("\n"),
      note,
      state,
      masters.find((m) => m.uid === id)?.display_name || (id ? previous : ""),
      id,
    ]);
  }
  return (
    <Editor
      title={row ? "Изменить заказ" : "Новый заказ"}
      close={close}
      submit={submit}
      remove={rights.admin && row ? () => update(null) : undefined}
    >
      <div className="pair">
        <label>
          Дата
          <input
            type="date"
            name="date"
            required={!row}
            defaultValue={row ? date.split(".").reverse().join("-") : today()}
          />
        </label>
        <label>
          Статус
          <select name="status" defaultValue={status}>
            {[...new Set([...stages, status])].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Устройство
        <input
          name="device"
          required
          autoComplete="off"
          list="devices"
          placeholder="Модель или номер устройства"
          defaultValue={device}
        />
      </label>
      <datalist id="devices">
        {[...devices].map((t) => (
          <option key={t}>{t}</option>
        ))}
      </datalist>
      <b>Работы</b>
      {jobs.map((job, i) => (
        <div key={i} className="job">
          <input
            aria-label="Работа"
            list="jobs"
            value={job}
            placeholder="Выберите или введите работу"
            onChange={(e) =>
              setJobs(jobs.map((t, j) => (i === j ? e.target.value : t)))
            }
          />
          <button
            type="button"
            className="round"
            aria-label="Убрать работу"
            onClick={() => setJobs(jobs.filter((_, j) => j !== i))}
          >
            <X />
          </button>
        </div>
      ))}
      <datalist id="jobs">
        {[...suggestions].map((t) => (
          <option key={t}>{t}</option>
        ))}
      </datalist>
      <button
        type="button"
        className="link"
        onClick={() => setJobs([...jobs, ""])}
      >
        <Plus />
        Добавить работу
      </button>
      <label>
        Мастер
        <select name="master" defaultValue={uid}>
          <option value="">Не назначен</option>
          {masters.map((m) => (
            <option key={m.uid} value={m.uid}>
              {m.display_name}
            </option>
          ))}
          {uid && !masters.some((m) => m.uid === uid) && (
            <option value={uid}>{previous} (ранее назначен)</option>
          )}
        </select>
      </label>
      <small>
        {warning ||
          (!masters.length ? "Нет аккаунтов с должностью «Мастер»." : "")}
      </small>
      <label>
        Комментарий
        <textarea name="comment" className="short" defaultValue={comment} />
      </label>
    </Editor>
  );
}
export default function Orders() {
  const { rights, data, save, db } = usePot();
  const [group, setGroup] = useState(Object.keys(data.O)[0]),
    [stage, setStage] = useState(""),
    [query, setQuery] = useState(""),
    [editing, edit] = useState<number | null>(null),
    [masters, setMasters] = useState<Master[]>([]),
    [warning, setWarning] = useState("");
  useEffect(() => {
    let active = true;
    getMasters(db)
      .then((m) => {
        if (active) {
          setMasters(m);
          setWarning("");
        }
      })
      .catch(() => {
        if (active) {
          setMasters([]);
          setWarning("Проверьте функцию pot_masters в Supabase.");
        }
      });
    return () => {
      active = false;
    };
  }, [db, editing]);
  const rows = data.O[group];
  const visible = rows
    .map((r, j) => ({
      r,
      j,
      master:
        masters.find((m) => m.uid === r[6])?.display_name ||
        r[5] ||
        "Не назначен",
    }))
    .filter(
      ({ r, master }) =>
        (!stage || r[4] === stage) &&
        matches([...r.slice(0, 5), master], query),
    );
  async function update(v: string[] | null) {
    await save({ key: "O", group, index: editing!, value: v });
    setStage("");
    setQuery("");
  }
  return (
    <>
      <Header title="Заказы">
        {rights.orders && <Add label="Заказ" click={() => edit(-1)} />}
      </Header>
      <div className="tools">
        <select
          aria-label="Список заказов"
          value={group}
          onChange={(e) => {
            setGroup(e.target.value);
            setQuery("");
          }}
        >
          {Object.keys(data.O).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <Find value={query} onChange={setQuery} />
        <select
          aria-label="Статус"
          value={stage}
          onChange={(e) => setStage(e.target.value)}
        >
          <option value="">Все статусы</option>
          {stages.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      {!visible.length && <p>Записей нет</p>}
      {visible.map(({ r, j, master }) => (
        <div className="order" key={j}>
          <div>
            <small>
              {r[0] || "Без даты"} · {master}
            </small>
            <b>{r[1]}</b>
            <p className="comment">{r[2]}</p>
            <small className="comment">{r[3]}</small>
          </div>
          <b className={"stage st" + stages.indexOf(r[4])}>{r[4]}</b>
          {rights.orders && <Edit click={() => edit(j)} />}
        </div>
      ))}
      {rights.orders && editing !== null && (
        <OrderEditor
          row={rows[editing]}
          masters={masters}
          warning={warning}
          close={() => edit(null)}
          update={update}
        />
      )}
    </>
  );
}
