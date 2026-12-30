"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Menu, Search, X, Pencil, Plus } from "lucide-react";
import { createContext, useContext } from "react";
export const MenuContext = createContext<() => void>(() => {});
export function Logo() {
  return (
    <div className="logo">
      <img src="/logo.svg" width="44" alt="" />
      <div>
        POT<small>Pedant our table</small>
      </div>
    </div>
  );
}
export function Header({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  const toggle = useContext(MenuContext);
  return (
    <header>
      <button aria-label="Меню" className="round mobile" onClick={toggle}>
        <Menu />
      </button>
      <h1>{title}</h1>
      {children}
    </header>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const [mobile] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 700px)").matches,
  );
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const el = ref.current;
    if (!mobile) el?.showModal();
    return () => {
      document.body.style.overflow = before;
      el?.close();
    };
  }, [mobile]);
  const contents = (
    <>
      <header>
        {mobile && (
          <button className="round" aria-label="Назад" onClick={close}>
            <ArrowLeft />
          </button>
        )}
        <h2>{title}</h2>
        <button className="round" onClick={close} aria-label="Закрыть">
          <X />
        </button>
      </header>
      <div className="panel-content">{children}</div>
    </>
  );
  if (mobile)
    return createPortal(
      <section role="region" aria-label={title} className="phone-screen panel">
        {contents}
      </section>,
      document.body,
    );
  return (
    <dialog className="panel" ref={ref} onCancel={close}>
      {contents}
    </dialog>
  );
}
export function Loading({ full = false }: { full?: boolean }) {
  return (
    <div role="status" className={full ? "splash full" : "splash"}>
      <Logo />
      <div className="track" />
      <small>Загружаем рабочее пространство</small>
    </div>
  );
}
export function Editor({
  title,
  close,
  submit,
  children,
  remove,
  readOnly = false,
}: {
  title: string;
  close: () => void;
  submit: (v: string[]) => Promise<void>;
  children: ReactNode;
  readOnly?: boolean;
  remove?: () => Promise<void>;
}) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    try {
      await fn();
      close();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <Modal title={title} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const vals = Array.from(new FormData(e.currentTarget).values(), (v) =>
            String(v),
          );
          run(() =>
            submit(
              e.target instanceof HTMLFormElement &&
                e.target.querySelector('input[type="password"]')
                ? vals
                : vals.map((x) => x.trim()),
            ),
          );
        }}
      >
        <div className="edit-scroll">{children}</div>
        <div className="tools actions-fixed">
          {error && <output>{error}</output>}
          {!readOnly && (
            <button disabled={busy} className="primary">
              {busy ? "Сохранение…" : "Сохранить"}
            </button>
          )}
          {remove && (
            <button
              type="button"
              className="soft"
              disabled={busy}
              onClick={() => {
                if (confirm("Удалить запись?")) run(remove);
              }}
            >
              Удалить
            </button>
          )}
        </div>
      </form>
    </Modal>
  );
}
export function Tabs({
  labels,
  index,
  change,
}: {
  labels: ReactNode[];
  index: number;
  change: (i: number) => void;
}) {
  return (
    <div className="tabs">
      {labels.map((t, i) => (
        <button
          key={i}
          className={index === i ? "on" : ""}
          aria-pressed={i === index}
          onClick={() => change(i)}
        >
          {t}
        </button>
      ))}
    </div>
  );
}
export function Find({
  value,
  onChange,
}: {
  value: string;
  onChange: (s: string) => void;
}) {
  return (
    <label className="search">
      <Search />
      <input
        type="search"
        aria-label="Поиск"
        placeholder="Поиск"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
export function Add({
  click,
  label = "Добавить",
}: {
  click: () => void;
  label?: string;
}) {
  return (
    <button className="primary" onClick={click}>
      <Plus />
      {label}
    </button>
  );
}
export function Edit({ click }: { click: () => void }) {
  return (
    <button className="round" aria-label="Изменить" onClick={click}>
      <Pencil />
    </button>
  );
}
