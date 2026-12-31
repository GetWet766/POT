"use client";
import {
  createContext,
  useContext,
  useState,
  useRef,
  useMemo,
  useEffect,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Calculator,
  History,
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
import { read, write } from "@/lib/database";
import { emptyRecords, toView, type Change, type Records } from "@/lib/records";
import type { Workbook } from "@/lib/model";
import { initial, type Entry, type Draft } from "@/lib/calculation";
import { Loading, Logo, Modal, MenuContext } from "./ui";
import { access, canSave } from "@/lib/access";
const pages = [
  ["/", "Калькулятор", Calculator],
  ["/prices", "Прайс-лист", Tags],
  ["/help", "Справка", BookOpen],
  ["/contacts", "Контакты", ContactRound],
  ["/schedule", "График", CalendarDays],
  ["/orders", "Заказы юрлиц", ClipboardList],
  ["/changes", "Что нового", History],
  ["/settings", "Настройки", Settings],
] as const;
type Shared = {
  rights: ReturnType<typeof access>;
  userId: string;
  data: Workbook;
  records: Records;
  refresh: () => Promise<void>;

  db: SupabaseClient;
  save: (d: Change) => Promise<void>;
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
  position,
  userId,
  db,

  email,
  logout,
  children,
}: {
  db: SupabaseClient;

  email: string;
  position: string;
  userId: string;
  logout: () => void;
  children: ReactNode;
}) {
  const [snapshot, setSnapshot] = useState<{ path: string; rows: Records }>({
      path: "",
      rows: emptyRecords(),
    }),
    [failure, setFailure] = useState(""),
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
  useEffect(() => {
    let active = true;
    setFailure("");
    read(db, path, userId)
      .then((rows) => {
        if (active) setSnapshot({ path, rows });
      })
      .catch((e) => {
        if (active) setFailure(e.message);
      });
    return () => {
      active = false;
    };
  }, [db, path, userId]);
  async function save(next: Change) {
    if (!canSave(position, next)) throw Error("Недостаточно прав");
    if (busy.current) throw Error("Дождитесь сохранения");
    busy.current = true;
    try {
      const rows = await write(db, snapshot.rows, next);
      setSnapshot((current) =>
        current === snapshot ? { path, rows } : current,
      );
      notify("Изменения сохранены");
    } finally {
      busy.current = false;
    }
  }
  const display = useMemo(() => toView(snapshot.rows), [snapshot.rows]);
  function navigate(href: string) {
    setOpen(false);
    router.push(href);
  }
  return (
    <Context.Provider
      value={{
        data: display,
        records: snapshot.rows,
        refresh: async () => {
          const rows = await read(db, path, userId);
          setSnapshot((prev) => (prev.path === path ? { path, rows } : prev));
        },
        rights: access(position),
        userId,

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
        <main key={path}>
          {failure ? (
            <>
              <p>{failure}</p>
              <button className="primary" onClick={() => location.reload()}>
                Повторить
              </button>
            </>
          ) : snapshot.path === path ? (
            children
          ) : (
            <Loading />
          )}
        </main>
      </MenuContext.Provider>
      {panel && (
        <Modal title={panel} close={() => setPanel("")}>
          {panel === "Профиль" ? (
            <>
              <p>
                {email} · {position}
              </p>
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
