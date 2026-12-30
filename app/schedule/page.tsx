"use client";
import { useState } from "react";
import { usePot } from "@/components/workspace";
import { Header, Modal } from "@/components/ui";
const statuses = ["Выходной", "Рабочий", "Плановый выходной", "Не указан"];
export default function Schedule() {
  const { rights, data, save } = usePot();
  const [month, setMonth] = useState(Object.keys(data.S)[0]),
    [cell, setCell] = useState<[number, number] | null>(null),
    [error, setError] = useState("");
  async function change(status: number) {
    if (!cell) return;
    const [branch, employee] = data.S[month][cell[0]];
    try {
      await save({
        key: "S",
        month,
        branch,
        employee,
        day: cell[1] + 1,
        state: status,
      });
      setCell(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <>
      <Header title="График" />
      <select
        aria-label="Месяц"
        value={month}
        onChange={(e) => setMonth(e.target.value)}
      >
        {Object.keys(data.S).map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
      {rights.manager && <p>Нажмите на день, чтобы изменить смену.</p>}
      {data.S[month].map(([loc, name, days], i) => (
        <div className="card shift" key={i}>
          <b>
            {loc} · {name}
          </b>
          <div>
            {days.map((v, k) => (
              <button
                key={k}
                disabled={!rights.manager}
                className={"day s" + v}
                title={statuses[v]}
                onClick={() => {
                  setCell([i, k]);
                  setError("");
                }}
              >
                {k + 1}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="tools">
        {statuses.map((x, i) => (
          <small key={i} className={"day s" + i}>
            {x}
          </small>
        ))}
      </div>
      {rights.manager && cell && (
        <Modal
          title={data.S[month][cell[0]][1] + " · " + (cell[1] + 1)}
          close={() => setCell(null)}
        >
          {statuses.map((t, i) => (
            <button key={t} className={"item s" + i} onClick={() => change(i)}>
              {t}
            </button>
          ))}
          {error && <output>{error}</output>}
        </Modal>
      )}
    </>
  );
}
