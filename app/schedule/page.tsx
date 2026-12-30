"use client";
import { useState } from "react";
import { usePot } from "@/components/workspace";
import { Header, Modal } from "@/components/ui";
const statuses = ["Выходной", "Рабочий", "Плановый выходной", "Не указан"];
export default function Schedule() {
  const { data, save } = usePot();
  const [month, setMonth] = useState(Object.keys(data.S)[0]),
    [cell, setCell] = useState<[number, number] | null>(null),
    [error, setError] = useState("");
  async function change(status: number) {
    if (!cell) return;
    const x = structuredClone(data);
    x.S[month][cell[0]][2][cell[1]] = status;
    try {
      await save(x);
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
      <p>Нажмите на день, чтобы изменить смену.</p>
      {data.S[month].map(([loc, name, days], i) => (
        <div className="card shift" key={i}>
          <b>
            {loc} · {name}
          </b>
          <div>
            {days.map((v, k) => (
              <button
                key={k}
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
      {cell && (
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
