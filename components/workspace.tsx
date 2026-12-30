"use client";
import {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Calculator,
  Tags,
  BookOpen,
  ContactRound,
  CalendarDays,
  ClipboardList,
  Settings,
  Download,
  UserRound,
  LogOut,
} from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { write } from "@/lib/database";
import type { Snapshot, Workbook } from "@/lib/model";
import { initial, type Entry, type Draft } from "@/lib/calculation";
import { Logo, Modal, MenuContext } from "./ui";
const pages = [
  ["/", "Калькулятор", Calculator],
  ["/prices", "Прайс-лист", Tags],
  ["/help", "Справка", BookOpen],
  ["/contacts", "Контакты", ContactRound],
  ["/schedule", "График", CalendarDays],
  ["/orders", "Заказы", ClipboardList],
  ["/settings", "Настройки", Settings],
] as const;
type Shared = {
  data: Workbook;

  db: SupabaseClient;
  save: (d: Workbook) => Promise<void>;
  draft: Draft;
  setDraft: Dispatch<SetStateAction<Draft>>;
  history: Entry[];
  remember: (x: Entry) => void;
  notify: (s: string) => void;
  install: () => void;
  logout: () => void;
};
const Context = createContext<Shared | null>(null);
export function usePot() {
  const x = useContext(Context);
  if (!x) throw Error("Нет доступа");
  return x;
}
export function Workspace({
  db,
  initialData,
  email,
  logout,
  children,
}: {
  db: SupabaseClient;
  initialData: Snapshot;
  email: string;
  logout: () => void;
  children: ReactNode;
}) {
  const [snapshot, setSnapshot] = useState(initialData),
    [draft, setDraft] = useState(initial),
    [history, setHistory] = useState<Entry[]>([]),
    [message, notify] = useState(""),
    [panel, setPanel] = useState("");
  const [open, setOpen] = useState(false);
  const busy = useRef(false),
    prompt = useRef<(Event & { prompt?: () => void }) | null>(null);
  const router = useRouter(),
    path = usePathname().replace(/\/$/, "") || "/";
  useEffect(() => {
    const capture = (e: Event) => {
      e.preventDefault();
      prompt.current = e;
    };
    window.addEventListener("beforeinstallprompt", capture);
    return () => window.removeEventListener("beforeinstallprompt", capture);
  }, []);
  useEffect(() => {
    const id = setTimeout(() => notify(""), 2600);
    return () => clearTimeout(id);
  }, [message]);
  function install() {
    if (prompt.current?.prompt) {
      prompt.current.prompt();
      prompt.current = null;
    } else setPanel("Установить POT");
  }
  async function save(next: Workbook) {
    if (busy.current) throw Error("Дождитесь сохранения");
    busy.current = true;
    try {
      setSnapshot(await write(db, snapshot.rev, next));
      notify("Изменения сохранены");
    } finally {
      busy.current = false;
    }
  }
  function navigate(href: string) {
    setOpen(false);
    router.push(href);
  }
  return (
    <Context.Provider
      value={{
        data: snapshot.body,

        db,
        save,
        draft,
        setDraft,
        history,
        remember: (x) => setHistory((h) => [x, ...h].slice(0, 50)),
        notify,
        install,
        logout,
      }}
    >
      <aside className={open ? "open" : ""}>
        <Logo />
        <nav>
          {pages.map(([href, t, Icon]) => (
            <button
              key={href}
              className={href === path ? "active" : ""}
              onClick={() => navigate(href)}
            >
              <Icon />
              {t}
            </button>
          ))}
        </nav>
        <footer>
          <button onClick={install}>
            <Download />
            Установить POT
          </button>
          <button className="profile" onClick={() => setPanel("Профиль")}>
            <UserRound />
            {email}
          </button>
        </footer>
      </aside>
      <button
        aria-label="Скрыть меню"
        className="shade"
        onClick={() => setOpen(false)}
      />
      <MenuContext.Provider value={() => setOpen((v) => !v)}>
        <main>{children}</main>
      </MenuContext.Provider>
      {panel && (
        <Modal title={panel} close={() => setPanel("")}>
          {panel === "Профиль" ? (
            <>
              <p>{email}</p>
              <button className="soft" onClick={logout}>
                <LogOut />
                Выйти
              </button>
            </>
          ) : (
            <p>
              В Chrome или Edge выберите «Установить приложение». На iPhone и
              iPad откройте Safari → «Поделиться» → «На экран Домой». Для работы
              нужна сеть.
            </p>
          )}
        </Modal>
      )}
      <div id="toast" role="status" className={message ? "show" : ""}>
        {message}
      </div>
    </Context.Provider>
  );
}
