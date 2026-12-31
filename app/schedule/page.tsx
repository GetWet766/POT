"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Header, Editor } from "@/components/ui";
import { Locations } from "@/components/locations";
import { usePot } from "@/components/workspace";
import { dateISO } from "@/lib/catalog";
const offStyle = { background: "#e1e6ef", color: "#43536b" };
const labels = ["Выходной", "Рабочий", "Плановый выходной", "Не указан"];
export default function Schedule() {
  const { db, records, rights, notify, refresh } = usePot();
  const [branch, pick] = useState(records.pot_branches[0]?.name || ""),
    [month, set] = useState(() => dateISO(new Date()).slice(0, 7)),
    [day, open] = useState(0),
    [adding, setAdding] = useState(false);
  const point = branch || records.pot_branches[0]?.name;
  const [y, m] = month.split("-").map(Number),
    first = new Date(y, m - 1, 1),
    offset = (first.getDay() + 6) % 7,
    count = new Date(y, m, 0).getDate();
  const rows = records.pot_shifts.filter(
    (s) => s.month_label === month && s.branch === point,
  );
  const names = [...new Set(rows.map((s) => s.employee))];
  const people = [...new Set(records.pot_shifts.map((s) => s.employee))];
  function move(delta: number) {
    set(dateISO(new Date(y, m - 1 + delta, 1)).slice(0, 7));
  }
  async function submit(values: string[]) {
    const changes = names.map((employee, i) => ({
      employee,
      state: +values[i],
    }));
    const [person, state] = values.slice(names.length);
    if (adding && !person) throw Error("Укажите сотрудника для новой смены");
    if (person) {
      if (names.includes(person)) throw Error("Имя уже есть в списке");
      changes.push({ employee: person, state: +state });
    }
    const edits = changes
      .map((c) => ({
        ...c,
        prev: rows.find((r) => r.day_no === day && r.employee === c.employee),
      }))
      .filter((c) => c.state !== (c.prev?.state ?? 3));
    if (!edits.length) return;
    const { error } = await db.rpc("pot_calendar_day", {
      p_branch: point,
      p_month: month,
      p_day: day,
      p_changes: edits.map((e) => ({
        employee: e.employee,
        state: e.state,
        rev: e.prev?.rev ?? null,
      })),
    });
    if (error)
      throw Error(
        "Не удалось сохранить день. Проверьте права и обновите график.",
      );
    await refresh();
    notify("График обновлён");
  }
  const days = Array.from({ length: count }, (_, i) => i + 1);
  return (
    <>
      <Header title="График" />
      <div className="tools">
        <select
          aria-label="Точка"
          value={point || ""}
          onChange={(e) => pick(e.target.value)}
        >
          {records.pot_branches.map((b) => (
            <option key={b.id} value={b.name}>
              {b.name}
              {b.priority === 1 ? " · Основная" : b.priority ? " · Моя" : ""}
            </option>
          ))}
        </select>
        <Locations mode="branch" />
      </div>
      {point && (
        <section className="calendar">
          <header>
            <button
              className="round"
              aria-label="Предыдущий месяц"
              onClick={() => move(-1)}
            >
              <ChevronLeft />
            </button>
            <h2>
              {first.toLocaleDateString("ru", {
                month: "long",
                year: "numeric",
              })}
            </h2>
            <button
              className="round"
              aria-label="Следующий месяц"
              onClick={() => move(1)}
            >
              <ChevronRight />
            </button>
          </header>
          <div className="week">
            {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((d) => (
              <small key={d}>{d}</small>
            ))}
            {days.map((n) => (
              <button
                key={n}
                style={n === 1 ? { gridColumnStart: offset + 1 } : {}}
                className={
                  dateISO(new Date(y, m - 1, n)) === dateISO(new Date())
                    ? "today"
                    : ""
                }
                onClick={() => {
                  setAdding(!names.length && rights.manager);
                  open(n);
                }}
              >
                <b>{n}</b>
                {rows
                  .filter((r) => r.day_no === n && r.state !== 3)
                  .map((r) => (
                    <span
                      key={r.id}
                      className={"s" + r.state}
                      title={r.employee + " · " + labels[r.state]}
                      aria-label={r.employee + " · " + labels[r.state]}
                      style={r.state === 0 ? offStyle : undefined}
                    >
                      {r.employee}
                    </span>
                  ))}
              </button>
            ))}
          </div>
          <div className="tools">
            <small className="day s1">Рабочий</small>
            <small className="day s0" style={offStyle}>
              Выходной
            </small>
            <small className="day s2">Плановый выходной</small>
            <small>Выберите день для подробностей</small>
          </div>
        </section>
      )}
      {day > 0 && (
        <Editor
          title={
            point +
            " · " +
            day +
            " " +
            new Date(y, m - 1, day).toLocaleDateString("ru", { month: "long" })
          }
          close={() => open(0)}
          submit={submit}
          readOnly={!rights.manager}
        >
          {names.map((n) => (
            <label key={n}>
              Смена · {n}
              <select
                disabled={!rights.manager}
                name={"shift-" + n}
                defaultValue={
                  rows.find((r) => r.employee === n && r.day_no === day)
                    ?.state ?? 3
                }
              >
                {labels.map((l, i) => (
                  <option key={l} value={i}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
          ))}
          {!names.length && !rights.manager && <p>Смен пока нет</p>}
          {rights.manager && !!names.length && (
            <button
              type="button"
              className="link"
              aria-expanded={adding}
              onClick={() => setAdding(!adding)}
            >
              {adding ? "Отменить добавление" : "+ Добавить сотрудника"}
            </button>
          )}
          {rights.manager && adding && (
            <>
              <label>
                Сотрудник
                <input
                  name="person"
                  required
                  list="people"
                  placeholder="Имя и фамилия"
                />
              </label>
              <datalist id="people">
                {people
                  .filter((p) => !names.includes(p))
                  .map((p) => (
                    <option key={p}>{p}</option>
                  ))}
              </datalist>
              <label>
                Смена нового сотрудника
                <select name="newState" defaultValue={1}>
                  {labels.slice(0, 3).map((l, i) => (
                    <option key={l} value={i}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
        </Editor>
      )}
    </>
  );
}
