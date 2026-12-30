"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  History,
  Laptop,
  Component,
  Smartphone,
  Boxes,
  HandCoins,
  RotateCcw,
  Check,
  Wrench,
  TriangleAlert,
  BadgeCheck,
  Tags,
  Copy,
  Bookmark,
  CircleHelp,
} from "lucide-react";
import { usePot } from "@/components/workspace";
import { Header, Modal, Tabs } from "@/components/ui";
import {
  tariff,
  costIndex,
  calculate,
  types,
  money,
  extras,
  type Draft,
} from "@/lib/calculation";
export default function Calculator() {
  const { rights, data, draft, setDraft, history, remember, notify } = usePot();
  const [panel, setPanel] = useState("");
  const router = useRouter();
  const { mode, cost, flags, source, fault } = draft;
  const part = mode === 3 ? draft.laptop : draft.part,
    idx = tariff(draft),
    fieldIndex = costIndex(draft);
  const result = calculate(data, draft),
    f = mode === 3 ? data.laptopFees! : data.F;
  function change(fn: (x: Draft) => void) {
    const next = structuredClone(draft);
    fn(next);
    setDraft(next);
  }
  function reset() {
    change((x) => {
      if (mode === 2) {
        x.fault = {};
        x.cost.fill("", 4, 7);
      } else if (mode === 1) {
        x.source = "";
        x.cost[3] = "";
      } else {
        x.flags[idx].fill(false);
        x.cost[fieldIndex] = "";
      }
    });
  }
  function field(i: number, t: string) {
    return (
      <label className="price">
        {t}
        <span>
          <input
            aria-label={t}
            type="number"
            min={0}
            step="any"
            inputMode="decimal"
            placeholder="0"
            value={cost[i]}
            onFocus={(e) => e.target.select()}
            onChange={(e) =>
              change((x) => {
                x.cost[i] = e.target.value;
                if (i === 3) x.source = "";
              })
            }
          />
          ₽
        </span>
      </label>
    );
  }
  async function savePrice(copy: boolean) {
    if (!result) return;
    if (copy)
      try {
        await navigator.clipboard.writeText(money(result.sum));
      } catch {
        setPanel("Цена для копирования");
        return;
      }
    remember({
      draft,
      sum: result.sum,
      time: new Date().toLocaleTimeString("ru", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    });
    notify(copy ? "Цена скопирована" : "Сохранено в историю");
  }
  return (
    <>
      <Header title="Калькулятор">
        <button className="history" onClick={() => setPanel("История")}>
          <History />
          История
        </button>
      </Header>
      <Tabs
        labels={[
          <>
            <Smartphone />
            Модульный
          </>,
          <>
            <Boxes />
            Аутсорсинг
          </>,
          <>
            <HandCoins />
            Выкуп
          </>,
          <>
            <Laptop />
            Ноутбуки
          </>,
        ]}
        index={mode}
        change={(mode) => setDraft({ ...draft, mode })}
      />
      <div className="grid">
        <div className="card form">
          <header>
            <h2>
              {
                [
                  "Тип ремонта",
                  "Стоимость аутсорса",
                  "Оценка устройства",
                  "Ремонт ноутбука",
                ][mode]
              }
            </h2>
            <button className="link" onClick={reset}>
              <RotateCcw />
              Сбросить
            </button>
          </header>
          {mode === 0 || mode === 3 ? (
            <>
              <div className="parts">
                {(mode === 3
                  ? ["Матрица", "АКБ", "Клавиатура", "Прочее"]
                  : ["Дисплей", "АКБ", "Шлейф / плата", "Прочее"]
                ).map((t, i) => (
                  <button
                    key={i}
                    className={part === i ? "picked" : ""}
                    onClick={() =>
                      setDraft({
                        ...draft,
                        [mode === 3 ? "laptop" : "part"]: i,
                      })
                    }
                  >
                    {i === 3 ? (
                      <Component className="part-icon" />
                    ) : mode === 3 && i === 0 ? (
                      <Laptop className="part-icon" />
                    ) : (
                      <i style={{ backgroundPosition: 50 * i + "% center" }} />
                    )}
                    {t}
                    {part === i && <Check />}
                  </button>
                ))}
              </div>
              {field(fieldIndex, "Стоимость запчасти")}
              <h2>Дополнительно</h2>
              {[Wrench, TriangleAlert, BadgeCheck].map((Icon, j) => (
                <label key={j} className="switch">
                  <Icon />
                  {extras[j]}
                  <small>+{f[j]}%</small>
                  <input
                    type="checkbox"
                    role="switch"
                    checked={flags[idx][j]}
                    onChange={(e) =>
                      change((x) => (x.flags[idx][j] = e.target.checked))
                    }
                  />
                </label>
              ))}
            </>
          ) : mode === 1 ? (
            <>
              <p>
                {source ||
                  "Введите сумму подрядчика или выберите работу из прайса MOS LCD."}
              </p>
              {field(3, "Себестоимость")}
              <button
                className="primary"
                onClick={() => router.push("/prices")}
              >
                <Tags />
                Выбрать из прайса
              </button>
            </>
          ) : (
            <>
              {field(4, "Средняя цена на Авито")}
              {field(5, "Расходы на ремонт")}
              {field(6, "Цена продажи")}
              <h2>Состояние устройства</h2>
              {data.B.map(([name, items, cap], i) => (
                <details key={i}>
                  <summary>
                    {name} · до {cap}%
                  </summary>
                  {items.map(([t, p], j) => (
                    <label key={j} className="check">
                      <input
                        type="checkbox"
                        checked={!!fault[i + "-" + j]}
                        onChange={(e) =>
                          change(
                            (x) => (x.fault[i + "-" + j] = e.target.checked),
                          )
                        }
                      />
                      {t} (−{p}%)
                    </label>
                  ))}
                </details>
              ))}
            </>
          )}
        </div>
        <div id="result" aria-live="polite">
          <div className="total">
            <div>
              {mode === 2 ? "Максимальная цена выкупа" : "Итого для клиента"}
            </div>
            <strong>{result ? money(result.sum) : "—"}</strong>
            <div className="actions">
              <button
                disabled={!result}
                className="yellow"
                onClick={() => savePrice(true)}
              >
                <Copy />
                Скопировать цену
              </button>
              <button
                className="bookmark"
                aria-label="Сохранить в историю"
                disabled={!result}
                onClick={() => savePrice(false)}
              >
                <Bookmark />
              </button>
            </div>
          </div>
          <div className="card detail">
            <header>
              <h2>Детали расчёта</h2>
              <button
                className="round"
                aria-label="Формула"
                onClick={() => setPanel("Формула")}
              >
                <CircleHelp />
              </button>
            </header>
            {result ? (
              result.rows.map(([t, v]) => (
                <div className="row" key={t}>
                  {t}
                  <b>{v}</b>
                </div>
              ))
            ) : (
              <p>Проверьте диапазон цен и введённые суммы.</p>
            )}
          </div>
        </div>
      </div>
      {panel && (
        <Modal title={panel} close={() => setPanel("")}>
          {panel === "История" ? (
            history.length ? (
              history.map((h, i) => (
                <button
                  className="item"
                  key={i}
                  onClick={() => {
                    setDraft(h.draft);
                    setPanel("");
                  }}
                >
                  {h.time} ·{" "}
                  {h.draft.mode === 2 ? "Выкуп" : types[tariff(h.draft)]} ·{" "}
                  {money(h.sum)}
                </button>
              ))
            ) : (
              "Здесь появятся сохранённые и скопированные расчёты за этот сеанс."
            )
          ) : panel === "Формула" ? (
            <>
              <p>
                {mode === 2
                  ? "Из средней цены вычитаем износ и " +
                    (f[7] + f[8]) +
                    "%. Прибыль учитывает расходы и комиссии."
                  : (mode === 1
                      ? "К базовой цене прибавляем " +
                        f[3] +
                        "%, затем корректировку " +
                        f[4] +
                        " ₽."
                      : "К стоимости детали применяем тариф, затем последовательно умножаем на выбранные коэффициенты.") +
                    " Округляем вверх с шагом " +
                    f[5] +
                    " ₽ и добавляем " +
                    f[6] +
                    " ₽."}
              </p>
              {rights.admin && (
                <button
                  className="soft"
                  onClick={() => router.push("/settings")}
                >
                  Настроить формулы
                </button>
              )}
            </>
          ) : (
            result && money(result.sum)
          )}
        </Modal>
      )}
    </>
  );
}
