"use client";
import { useState } from "react";
import { usePot } from "./workspace";
import { Editor, Add, Edit } from "./ui";
import { MapPin, Building2 } from "lucide-react";
export function Locations({
  mode = "all",
}: {
  mode?: "all" | "branch" | "company";
}) {
  const { db, records, refresh, notify, rights } = usePot();
  const [selected, set] = useState<{ company: boolean; index: number } | null>(
    null,
  );
  if (!rights.manager) return null;
  const companies = records.pot_order_groups,
    branches = records.pot_branches;
  const company = selected?.company;
  const current = selected
    ? (company ? companies : branches)[selected.index]
    : null;
  async function submit([name, extra]: string[]) {
    if (!name) throw Error("Введите название");
    const api = db.from(company ? "pot_order_groups" : "pot_branches");
    const fields: Record<string, string | null> = company
      ? { name, branch_id: extra || null }
      : current
        ? { address: extra }
        : { name, address: extra };
    const { error, data } = await (
      current
        ? api.update(fields).eq("id", current.id).eq("rev", current.rev)
        : api.insert(fields)
    ).select("id");
    if (error || !data?.length)
      throw Error(
        error?.code === "23505"
          ? "Такое название уже есть"
          : "Не удалось сохранить. Обновите страницу и проверьте доступ.",
      );
    await refresh();
    notify("Сохранено");
  }
  return (
    <>
      {[false, true]
        .filter((c) => mode === "all" || (mode === "company") === c)
        .map((c) => (
          <div
            key={String(c)}
            className={mode === "all" ? "card team" : "inline-add"}
          >
            {mode === "all" ? (
              <>
                <header>
                  <h2>{c ? "Юридические лица" : "Точки"}</h2>
                  <Add click={() => set({ company: c, index: -1 })} />
                </header>
                {(c ? companies : branches).map((r, i) => (
                  <div className="row" key={r.id}>
                    <div>
                      <b>{r.name}</b>
                      <small>
                        {"branch_id" in r
                          ? branches.find((b) => b.id === r.branch_id)?.name ||
                            "Точка не назначена"
                          : r.address}
                      </small>
                    </div>
                    <Edit click={() => set({ company: c, index: i })} />
                  </div>
                ))}
              </>
            ) : (
              <button
                className="soft"
                onClick={() => set({ company: c, index: -1 })}
              >
                {c ? <Building2 /> : <MapPin />}
                {c ? "Добавить юрлицо" : "Добавить точку"}
              </button>
            )}
          </div>
        ))}
      {selected && (
        <Editor
          title={company ? "Юридическое лицо" : "Точка"}
          close={() => set(null)}
          submit={submit}
        >
          <label>
            Название
            <input
              name="name"
              required
              readOnly={!company && !!current}
              defaultValue={current?.name}
            />
          </label>
          {company ? (
            <label>
              Точка
              <select
                name="branch"
                required
                defaultValue={
                  current && "branch_id" in current
                    ? current.branch_id || ""
                    : ""
                }
              >
                <option value="">Выберите точку</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label>
              Адрес
              <input
                name="address"
                defaultValue={
                  current && "address" in current ? current.address : ""
                }
              />
            </label>
          )}
        </Editor>
      )}
    </>
  );
}
