"use client";
import { useEffect, useState } from "react";
import { Plus, X, MapPin, Building2 } from "lucide-react";
import { usePot } from "@/components/workspace";
import { Header, Editor, Find, Add, Edit } from "@/components/ui";
import { Locations } from "@/components/locations";
import { Suggest } from "@/components/suggest";
import { getMasters } from "@/lib/database";
import { matches, stages, type Master } from "@/lib/model";
import { devices, services, colors, cleanJob, dateISO } from "@/lib/catalog";
import type { Records } from "@/lib/records";
type Order = Records["pot_orders"][number];
const blank = () => ({
  service: "",
  master_id: null as string | null,
  master_name: "",
  seq: 0,
});
function Form({
  row,
  group,
  close,
  masters,
}: {
  row?: Order;
  group: string;
  close: () => void;
  masters: Master[];
}) {
  const { db, records, refresh, notify, rights } = usePot();
  const [company, choose] = useState(row?.group_id || group),
    [category, cat] = useState(row?.category || "Геймпад"),
    [model, device] = useState(row?.device || ""),
    [color, paint] = useState(row?.color || "");
  const [tasks, set] = useState(() =>
    row?.pot_order_tasks.length
      ? [...row.pot_order_tasks].sort((a, b) => a.seq - b.seq)
      : [blank()],
  );
  const branch = records.pot_order_groups.find(
    (g) => g.id === company,
  )?.branch_id;
  const options =
    category === "Телефон"
      ? [
          ...new Set(
            records.pot_mos_prices
              .map((p) => p.model)
              .filter((t) => !/ipad|watch|tab |mediapad/i.test(t)),
          ),
        ]
      : devices[category] || [];
  async function submit([day, status, tag, notes]: string[]) {
    if (
      !model.trim() ||
      !company ||
      !tasks.length ||
      tasks.some((t) => !t.service.trim())
    )
      throw Error("Укажите юрлицо, устройство и работы");
    const { error } = await db.rpc("pot_save_order", {
      p_id: row?.id || null,
      p_rev: row?.rev || null,
      p_order: {
        group_id: company,
        received_on: day || null,
        status,
        device: model.trim(),
        category,
        color: color.trim(),
        asset_tag: tag,
        notes,
      },
      p_tasks: tasks.map((t) => ({
        service: t.service.trim(),
        master_id: t.master_id,
      })),
    });
    if (error)
      throw Error(
        error.code === "40001"
          ? "Заказ уже изменён. Обновите список."
          : error.code === "23514"
            ? "Проверьте назначение мастеров."
            : "Не удалось сохранить заказ. Проверьте доступ и миграцию.",
      );
    await refresh();
    notify("Заказ сохранён");
  }
  async function remove() {
    if (!row) return;
    const { data, error } = await db
      .from("pot_orders")
      .delete()
      .eq("id", row.id)
      .eq("rev", row.rev)
      .select("id");
    if (error || !data?.length) throw Error("Заказ изменён или нет доступа");
    await refresh();
    notify("Заказ удалён");
  }
  return (
    <Editor
      title={row ? "Заказ юрлица" : "Новый заказ юрлица"}
      close={close}
      submit={submit}
      remove={rights.admin && row ? remove : undefined}
    >
      <label>
        Юридическое лицо
        <select
          required
          value={company}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">Выберите организацию</option>
          {records.pot_order_groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </label>
      <small>
        {records.pot_branches.find((b) => b.id === branch)?.name ||
          "Точка не назначена"}
      </small>
      <div className="pair">
        <label>
          Дата
          <input
            name="date"
            type="date"
            required={!row}
            defaultValue={row ? row.received_on || "" : dateISO(new Date())}
          />
        </label>
        <label>
          Статус
          <select name="status" defaultValue={row?.status || stages[0]}>
            {stages.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
      </div>
      <h3>Устройство</h3>
      <div className="pair">
        <label>
          Категория
          <select value={category} onChange={(e) => cat(e.target.value)}>
            {Object.keys(devices).map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Инвентарный №<input name="tag" defaultValue={row?.asset_tag} />
        </label>
      </div>
      <Suggest
        label="Модель"
        value={model}
        options={options}
        change={device}
        required
      />
      <Suggest label="Цвет" value={color} options={colors} change={paint} />
      <h3>Работы и исполнители</h3>
      {tasks.map((t, i) => (
        <div className="jobcard" key={i}>
          <header>
            <b>Работа {i + 1}</b>
            {tasks.length > 1 && (
              <button
                type="button"
                className="round"
                aria-label="Убрать работу"
                onClick={() => set(tasks.filter((_, k) => k !== i))}
              >
                <X />
              </button>
            )}
          </header>
          <Suggest
            label="Услуга"
            options={services}
            value={t.service}
            required
            change={(v) =>
              set(tasks.map((x, k) => (k === i ? { ...x, service: v } : x)))
            }
          />
          <label>
            Мастер
            <select
              value={t.master_id || ""}
              onChange={(e) =>
                set(
                  tasks.map((x, k) =>
                    k === i ? { ...x, master_id: e.target.value || null } : x,
                  ),
                )
              }
            >
              <option value="">Не назначен</option>
              {masters.map((m) => (
                <option key={m.uid} value={m.uid}>
                  {m.display_name}
                </option>
              ))}
              {t.master_id && !masters.some((m) => m.uid === t.master_id) && (
                <option value={t.master_id}>
                  {t.master_name} · проверьте назначение
                </option>
              )}
            </select>
          </label>
        </div>
      ))}
      <button
        type="button"
        className="link"
        onClick={() => set([...tasks, blank()])}
      >
        <Plus />
        Добавить работу
      </button>
      <label>
        Комментарий
        <textarea name="notes" className="short" defaultValue={row?.notes} />
      </label>
    </Editor>
  );
}
export default function Orders() {
  const { db, records, rights } = usePot();
  const [group, select] = useState(""),
    [branch, filter] = useState(
      records.pot_branches.find((b) => b.priority === 1)?.id || "",
    ),
    [stage, setStage] = useState(""),
    [query, search] = useState(""),
    [editing, edit] = useState<Order | null | undefined>(),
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
        if (active) setWarning("Список мастеров недоступен");
      });
    return () => {
      active = false;
    };
  }, [db, editing]);
  const companies = records.pot_order_groups.filter(
    (g) => !branch || g.branch_id === branch,
  );
  const visible = records.pot_orders
    .map((o) => ({
      o,
      g: companies.find((c) => c.id === o.group_id),
      tasks: [...o.pot_order_tasks]
        .sort((a, b) => a.seq - b.seq)
        .map((t) => [
          cleanJob(t.service),
          masters.find((m) => m.uid === t.master_id)?.display_name ||
            t.master_name ||
            "Не назначен",
        ]),
    }))
    .filter(
      ({ o, g, tasks }) =>
        g &&
        (!group || o.group_id === group) &&
        (!stage || o.status === stage) &&
        matches(
          [
            g.name,
            o.device,
            o.category,
            o.color,
            o.asset_tag,
            o.notes,
            ...tasks.flat(),
          ],
          query,
        ),
    );
  return (
    <>
      <Header title="Заказы юрлиц">
        {rights.orders && <Add label="Заказ" click={() => edit(null)} />}
      </Header>
      <div className="tools">
        <Find value={query} onChange={search} />
        <Locations mode="company" />
      </div>
      <div className="tools filters">
        <select
          aria-label="Точка"
          value={branch}
          onChange={(e) => {
            filter(e.target.value);
            select("");
          }}
        >
          <option value="">Все точки</option>
          {records.pot_branches.map((b) => (
            <option value={b.id} key={b.id}>
              {b.name}
              {b.priority === 1 ? " · Основная" : b.priority ? " · Моя" : ""}
            </option>
          ))}
        </select>
        <select
          aria-label="Юрлицо"
          value={group}
          onChange={(e) => select(e.target.value)}
        >
          <option value="">Все юрлица</option>
          {companies.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Статус"
          value={stage}
          onChange={(e) => setStage(e.target.value)}
        >
          <option value="">Все статусы</option>
          {stages.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      {warning && <p>{warning}</p>}
      {!visible.length && <p>Заказов нет</p>}
      {visible.map(({ o, g, tasks }) => (
        <div key={o.id} className="workorder">
          <header>
            <small>
              <Building2 />
              {g?.name} ·{" "}
              {records.pot_branches.find((b) => b.id === g?.branch_id)?.name ||
                "Без точки"}{" "}
              · {o.received_on?.split("-").reverse().join(".") || "Без даты"}
            </small>
            {rights.orders && <Edit click={() => edit(o)} />}
          </header>
          <header>
            <h2>{o.device}</h2>
            <b className={"stage st" + stages.indexOf(o.status)}>{o.status}</b>
          </header>
          <small>
            {[o.category, o.color, o.asset_tag && "№ " + o.asset_tag]
              .filter(Boolean)
              .join(" · ")}
          </small>
          {tasks.map(([service, name], i) => (
            <div key={i} className="workline">
              <span>{service}</span>
              <b>{name}</b>
            </div>
          ))}
          {o.notes && <small className="comment">{o.notes}</small>}
        </div>
      ))}
      {editing !== undefined && (
        <Form
          row={editing || undefined}
          masters={masters}
          group={group || companies[0]?.id || ""}
          close={() => edit(undefined)}
        />
      )}
    </>
  );
}
