"use client";
import { useEffect, useState, useRef, type ReactNode } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { connect, configured, valid } from "@/lib/database";

import { Workspace } from "./workspace";
import { Loading, Logo } from "./ui";
type AccountData = { position: string; id: string; email: string };
export function Account({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<SupabaseClient | null>(null),
    [busy, setBusy] = useState(true),
    [error, setError] = useState(""),
    [user, setUser] = useState<AccountData>();
  const generation = useRef(0);
  function lock(message = "") {
    generation.current++;
    setUser(undefined);
    setError(message);
    setBusy(false);
  }
  async function authenticate(
    client: SupabaseClient,
    credentials?: { email: string; password: string },
  ) {
    const id = ++generation.current;
    setBusy(true);
    setError("");
    try {
      if (credentials) {
        const { error } = await client.auth.signInWithPassword(credentials);
        if (error) throw Error("Проверьте почту и пароль");
      }
      const {
        data: { user },
      } = await client.auth.getUser();
      if (!user) return;
      const membership = await client
        .from("pot_members")
        .select("uid,position")
        .eq("uid", user.id)
        .single();
      if (membership.error || !membership.data?.position)
        throw Error("Нет доступа. Проверьте pot_members и подключение.");
      if (id === generation.current)
        setUser({
          position: membership.data.position,
          id: user.id,
          email: user.email || "Профиль",
        });
    } catch (e) {
      if (id === generation.current) setError((e as Error).message);
    } finally {
      if (id === generation.current) setBusy(false);
    }
  }
  useEffect(() => {
    localStorage.removeItem("pot");
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    const client = connect();
    if (!client) {
      setBusy(false);
      return;
    }
    setDb(client);
    authenticate(client);
    return () => {
      generation.current++;
    };
  }, []);
  useEffect(() => {
    if (!db) return;
    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || (user && session?.user.id !== user.id))
        lock();
    });
    let active = true;
    async function check() {
      if (!db || !user || document.hidden) return;
      const { data, error } = await db
        .from("pot_members")
        .select("uid,position")
        .eq("uid", user.id)
        .single();
      if (active && (error || !data?.position))
        lock("Проверьте доступ к POT и подключение");
      else if (active && data && data.position !== user.position)
        setUser({ ...user, position: data.position });
    }
    const timer = setInterval(check, 60000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", check);
    return () => {
      active = false;
      subscription.unsubscribe();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", check);
    };
  }, [db, user]);
  async function logout() {
    lock();
    await db?.auth.signOut({ scope: "local" });
  }
  if (busy) return <Loading full />;
  if (db && user)
    return (
      <Workspace
        key={user.id + user.position}
        position={user.position}
        userId={user.id}
        db={db}

        email={user.email}
        logout={logout}
      >
        {children}
      </Workspace>
    );
  return (
    <main className="guest">
      <div className="card login">
        <Logo />
        {busy ? (
          <p>Загрузка…</p>
        ) : db ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              authenticate(db, {
                email: String(f.get("email")).trim(),
                password: String(f.get("password")),
              });
            }}
          >
            <h2>Вход в рабочий кабинет</h2>
            <label>
              Почта
              <input
                type="email"
                name="email"
                autoComplete="username"
                required
              />
            </label>
            <label>
              Пароль
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </label>
            <button className="primary">Войти</button>
            {!configured && (
              <>
                <p>{localStorage.getItem("pot.project")}</p>
                <button
                  className="soft"
                  type="button"
                  onClick={async () => {
                    await logout();
                    localStorage.removeItem("pot.project");
                    localStorage.removeItem("pot.key");
                    location.reload();
                  }}
                >
                  Сменить проект
                </button>
              </>
            )}
          </form>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget),
                url = String(f.get("url")).trim().replace(/\/$/, ""),
                key = String(f.get("key")).trim();
              if (!valid(url, key))
                return setError("Проверьте URL и публичный ключ Supabase");
              localStorage.setItem("pot.project", url);
              localStorage.setItem("pot.key", key);
              location.reload();
            }}
          >
            <h2>Подключение базы</h2>
            <p>
              Укажите проект Supabase для POT. Настройки сохранятся в этом
              браузере.
            </p>
            <label>
              URL проекта
              <input
                name="url"
                required
                type="url"
                placeholder="https://….supabase.co"
              />
            </label>
            <label>
              Публичный ключ
              <input
                name="key"
                required
                placeholder="sb_publishable_…"
                autoComplete="off"
              />
            </label>
            <button className="primary">Перейти ко входу</button>
          </form>
        )}
        {error && <output>{error}</output>}
      </div>
    </main>
  );
}
