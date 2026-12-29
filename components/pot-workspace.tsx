"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowRight, ArrowUpRight, BadgeCheck, BookOpen, Calculator, Check, CheckCircle2,
  ChevronDown, ChevronRight, CircleHelp, ClipboardList, Copy, Database, ExternalLink,
  FileText, Gamepad2, Home, Info, Laptop, LockKeyhole, LogIn, LogOut, MapPin,
  Menu, Monitor, MoreHorizontal, Pencil, Phone, Plus, Search, Send, Settings2, ShieldCheck,
  Smartphone, Sparkles, Trash2, TrendingUp, Truck, UserRound, Wifi, WifiOff,
  Wrench, X, Zap, SlidersHorizontal
} from "lucide-react";
import { createClient, hasSupabaseEnv } from "@/lib/supabase/client";
import type { AuthChangeEvent, Session, User } from "@supabase/supabase-js";
import { loadWorkspaceData } from "@/lib/data";
import { seedData } from "@/lib/seed";
import { calculateBuyback, calculateModulePrice, calculateOutsourcePrice, buybackChecks } from "@/lib/pricing";
import type { ContactItem, HelpArticle, PriceItem, PricingRule, WorkspaceData } from "@/lib/types";

type Tab = "home" | "calculator" | "buyback" | "prices" | "knowledge" | "contacts" | "admin";
type EditorKind = "price" | "rule" | "help" | "contact";
type EditorState = { kind: EditorKind; value: any };

const NAV: Array<{ id: Tab; label: string; icon: typeof Home; group?: string }> = [
  { id: "home", label: "Обзор", icon: Home, group: "Рабочее" },
  { id: "calculator", label: "Калькулятор", icon: Calculator },
  { id: "buyback", label: "Оценка выкупа", icon: Smartphone },
  { id: "prices", label: "Прайс-лист", icon: ClipboardList, group: "Справочники" },
  { id: "knowledge", label: "База знаний", icon: BookOpen },
  { id: "contacts", label: "Контакты", icon: Phone },
];

const TITLES: Record<Tab, { title: string; eyebrow: string; description: string }> = {
  home: { title: "Рабочий стол", eyebrow: "POT / РАБОЧЕЕ ПРОСТРАНСТВО", description: "Инструменты и справочники мастерской в одном месте." },
  calculator: { title: "Калькулятор ремонта", eyebrow: "РАСЧЁТ СТОИМОСТИ", description: "Рассчитайте стоимость модульного ремонта или аутсорса по рабочим правилам." },
  buyback: { title: "Оценка выкупа", eyebrow: "ОЦЕНКА УСТРОЙСТВА", description: "Чек-лист состояния устройства, предельная цена выкупа и ожидаемая прибыль." },
  prices: { title: "Прайс-лист", eyebrow: "СПРАВОЧНИК ЦЕН", description: "Услуги, расходники и запчасти. Цены можно поддерживать из админ-панели." },
  knowledge: { title: "База знаний", eyebrow: "ИНСТРУКЦИИ И ПРАВИЛА", description: "Правила подбора запчастей, доставки и выполнения работ." },
  contacts: { title: "Контакты", eyebrow: "КОНТАКТЫ МАСТЕРСКОЙ", description: "Рабочие контакты и полезные ссылки команды." },
  admin: { title: "Управление POT", eyebrow: "УПРАВЛЕНИЕ ПРИЛОЖЕНИЕМ", description: "Редактирование цен, формул, справки и контактной информации." },
};

const money = (value: number) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(Math.round(Number.isFinite(value) ? value : 0)) + " ₽";
const percent = (value: number) => `${(value * 100).toLocaleString("ru-RU", { maximumFractionDigits: 1 })}%`;

export function PotWorkspace() {
  const [data, setData] = useState<WorkspaceData>(seedData);
  const [tab, setTab] = useState<Tab>("home");
  const [loading, setLoading] = useState(true);
  const [usingFallback, setUsingFallback] = useState(true);
  const [connected, setConnected] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [online, setOnline] = useState(true);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    const result = await loadWorkspaceData();
    setData(result.data);
    setUsingFallback(result.usingFallback);
    setConnected(hasSupabaseEnv() && !result.usingFallback);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
    const supabase = createClient();
    if (supabase) {
      supabase.auth.getUser().then(async ({ data: authData }: { data: { user: User | null } }) => {
        const user = authData.user;
        if (!user) return;
        setEmail(user.email ?? null);
        const profile = await supabase.from("profiles").select("is_admin").eq("id", user.id).maybeSingle();
        setIsAdmin(Boolean(profile.data?.is_admin));
      });
      const { data: listener } = supabase.auth.onAuthStateChange((_event: AuthChangeEvent, session: Session | null) => {
        setEmail(session?.user.email ?? null);
        if (!session?.user) setIsAdmin(false);
        if (session?.user) {
          window.setTimeout(async () => {
            const profile = await supabase.from("profiles").select("is_admin").eq("id", session.user.id).maybeSingle();
            setIsAdmin(Boolean(profile.data?.is_admin));
          }, 0);
        }
      });
      return () => listener.subscription.unsubscribe();
    }
  }, [refresh]);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    setOnline(navigator.onLine);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const saveEntity = async (kind: EditorKind, value: any) => {
    const supabase = createClient();
    if (!supabase || !isAdmin) {
      setToast("Сохранение доступно после подключения Supabase и входа администратора.");
      return false;
    }
    const table = ({ price: "price_items", rule: "pricing_rules", help: "help_articles", contact: "contacts" } as const)[kind];
    const payload = { ...value };
    if (!payload.id || String(payload.id).startsWith("seed-")) delete payload.id;
    const { error } = await supabase.from(table).upsert(payload).select().single();
    if (error) {
      setToast(`Не удалось сохранить: ${error.message}`);
      return false;
    }
    await refresh();
    setToast("Изменения сохранены.");
    return true;
  };

  const deleteEntity = async (kind: EditorKind, id: string) => {
    const supabase = createClient();
    if (!supabase || !isAdmin || id.startsWith("seed-")) {
      setToast("Сначала примените SQL-инициализацию Supabase, затем редактируйте данные.");
      return;
    }
    const table = ({ price: "price_items", rule: "pricing_rules", help: "help_articles", contact: "contacts" } as const)[kind];
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) setToast(`Не удалось удалить: ${error.message}`);
    else { await refresh(); setToast("Запись удалена."); }
  };

  const saveSetting = async (key: string, value: any) => {
    const supabase = createClient();
    if (!supabase || !isAdmin) { setToast("Нет подключения или прав администратора."); return false; }
    const { error } = await supabase.from("app_settings").upsert({ key, value }, { onConflict: "key" });
    if (error) { setToast(`Не удалось сохранить настройки: ${error.message}`); return false; }
    await refresh();
    setToast("Настройки обновлены.");
    return true;
  };

  const login = async (event: FormEvent) => {
    event.preventDefault();
    const supabase = createClient();
    if (!supabase) { setToast("Сначала заполните переменные Supabase в .env.local."); return; }
    setLoginBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: loginEmail, password: loginPassword });
    setLoginBusy(false);
    if (error) { setToast(`Ошибка входа: ${error.message}`); return; }
    setLoginOpen(false);
    setLoginPassword("");
    setToast("Вход выполнен. Проверяем права доступа…");
  };

  const logout = async () => {
    const supabase = createClient();
    if (supabase) await supabase.auth.signOut();
    setEmail(null); setIsAdmin(false); setTab("home"); setToast("Вы вышли из аккаунта.");
  };

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  };

  const title = TITLES[tab];
  const openNew = (kind: EditorKind) => {
    const templates: Record<EditorKind, any> = {
      price: { category: "iPhone · дисплеи", title: "", subtitle: "", price: "", sort_order: data.priceItems.length + 1 },
      rule: { kind: "module", service_type: "Дисплей", price_from: 0, price_to: 999999, markup: 1.5, markup_type: "coefficient", sort_order: data.pricingRules.length + 1 },
      help: { category: "Общее", title: "", body: "", sort_order: data.helpArticles.length + 1 },
      contact: { label: "", value: "", url: "", note: "", sort_order: data.contacts.length + 1 },
    };
    setEditor({ kind, value: templates[kind] });
  };

  return (
    <div className="pot-shell">
      <aside className="sidebar">
        <div className="brand-lockup" onClick={() => setTab("home")} role="button" tabIndex={0}>
          <div className="brand-mark">P<span>.</span></div>
          <div><div className="brand-name">POT</div><div className="brand-caption">PEDANT OUR TABLE</div></div>
        </div>
        <div className="workspace-chip"><span className="workspace-dot" /> КОМАНДА PEDANT <span className="workspace-chip-tail">01</span></div>
        <nav className="side-nav">
          {NAV.map((item, index) => {
            const Icon = item.icon;
            return <div key={item.id}>
              {item.group && <div className={`nav-group ${index ? "nav-group-spaced" : ""}`}>{item.group}</div>}
              <button className={`nav-link ${tab === item.id ? "active" : ""}`} onClick={() => setTab(item.id)}>
                <Icon size={18} strokeWidth={1.8} /><span>{item.label}</span>{tab === item.id && <span className="nav-active-dot" />}
              </button>
            </div>;
          })}
          <div className="admin-nav-wrap"><div className="nav-group nav-group-spaced">Система</div><button className={`nav-link ${tab === "admin" ? "active" : ""}`} onClick={() => setTab("admin")}><Settings2 size={18} /><span>Администрирование</span>{tab === "admin" && <span className="nav-active-dot" />}</button></div>
        </nav>
        <div className="sidebar-bottom">
          <div className={`system-status ${online ? "" : "is-offline"}`}>
            {online ? <Wifi size={15} /> : <WifiOff size={15} />}
            <span>{online ? "Сеть доступна" : "Нет соединения"}</span>
            <span className="status-pulse" />
          </div>
          <div className="sidebar-user">
            <div className="avatar">{email ? email.slice(0,1).toUpperCase() : "P"}</div>
            <div className="sidebar-user-text"><strong>{email ? email.split("@")[0] : "Команда Pedant"}</strong><span>{isAdmin ? "Администратор" : "Рабочее пространство"}</span></div>
            {email ? <button className="icon-button sidebar-logout" title="Выйти" onClick={logout}><LogOut size={16} /></button> : <button className="icon-button sidebar-logout" title="Войти" onClick={() => setLoginOpen(true)}><LogIn size={16} /></button>}
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="mobile-brand" onClick={() => { setTab("home"); setMobileMoreOpen(false); }}><div className="brand-mark small">P<span>.</span></div><b>POT</b></div>
          <div className="breadcrumbs"><span>Pedant</span><ChevronRight size={14} /><strong>{title.title}</strong></div>
          <div className="topbar-actions">
            <div className={`connection-pill ${connected ? "connected" : "preview"}`}><span />{connected ? "База подключена" : "Режим предпросмотра"}</div>
            {installPrompt && <button className="install-button" onClick={handleInstall}><ArrowDownToLineFallback /> Установить</button>}
            {email ? <button className="user-pill" onClick={() => isAdmin ? setTab("admin") : setToast("У аккаунта нет прав администратора.")}><span className="avatar mini">{email.slice(0,1).toUpperCase()}</span><span>{email.split("@")[0]}</span></button> : <button className="login-button" onClick={() => setLoginOpen(true)}><LockKeyhole size={15} /> Войти</button>}
          </div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div><div className="eyebrow">{title.eyebrow}</div><h1>{title.title}</h1><p>{title.description}</p></div>
            <div className="heading-meta"><span className="live-dot" /> <span>{connected ? "Синхронизация активна" : "Локальный предпросмотр"}</span></div>
          </div>
          {usingFallback && <div className="preview-banner"><Info size={16} /><div><strong>Демо-режим.</strong> Данные из исходных таблиц показаны для знакомства с интерфейсом. Для общего доступа и сохранения изменений подключите Supabase и примените <code>supabase/schema.sql</code>.</div><button onClick={() => setTab("admin")}>Как подключить <ArrowRight size={14} /></button></div>}

          {tab === "home" && <Dashboard data={data} onNavigate={setTab} loading={loading} connected={connected} />}
          {tab === "calculator" && <CalculatorPage data={data} />}
          {tab === "buyback" && <BuybackPage settings={data.settings.buyback ?? seedData.settings.buyback} />}
          {tab === "prices" && <PricesPage data={data} isAdmin={isAdmin} onNew={() => openNew("price")} onEdit={(row) => setEditor({ kind: "price", value: row })} />}
          {tab === "knowledge" && <KnowledgePage articles={data.helpArticles} isAdmin={isAdmin} onNew={() => openNew("help")} onEdit={(row) => setEditor({ kind: "help", value: row })} />}
          {tab === "contacts" && <ContactsPage contacts={data.contacts} isAdmin={isAdmin} onNew={() => openNew("contact")} onEdit={(row) => setEditor({ kind: "contact", value: row })} />}
          {tab === "admin" && <AdminPage data={data} isAdmin={isAdmin} connected={connected} email={email} onLogin={() => setLoginOpen(true)} onNew={openNew} onEdit={(kind, value) => setEditor({ kind, value })} onDelete={deleteEntity} onSaveSetting={saveSetting} />}

          <footer className="page-footer"><span><b>POT</b> · Pedant our table</span><span>Рабочий инструмент мастерской <i>•</i> {new Date().getFullYear()}</span></footer>
        </div>
      </main>

      {mobileMoreOpen && <>
        <button className="mobile-menu-scrim" aria-label="Закрыть меню" onClick={() => setMobileMoreOpen(false)} />
        <div className="mobile-more-menu" role="menu">
          <div className="mobile-more-heading">Другие разделы</div>
          <button role="menuitem" onClick={() => { setTab("knowledge"); setMobileMoreOpen(false); }}><BookOpen size={19} /><span>База знаний</span><ChevronRight size={16} /></button>
          <button role="menuitem" onClick={() => { setTab("contacts"); setMobileMoreOpen(false); }}><Phone size={19} /><span>Контакты</span><ChevronRight size={16} /></button>
          <button role="menuitem" onClick={() => { setTab("admin"); setMobileMoreOpen(false); }}><Settings2 size={19} /><span>Администрирование</span><ChevronRight size={16} /></button>
        </div>
      </>}
      <nav className="mobile-nav" aria-label="Основная навигация">
        {(["home", "calculator", "buyback", "prices"] as Tab[]).map((id) => {
          const item = NAV.find((entry) => entry.id === id)!;
          const Icon = item.icon;
          const label = id === "home" ? "Обзор" : id === "calculator" ? "Расчёт" : id === "buyback" ? "Выкуп" : "Прайс";
          return <button key={id} className={tab === id ? "active" : ""} onClick={() => { setTab(id); setMobileMoreOpen(false); }}><Icon size={21} strokeWidth={1.9} /><span>{label}</span></button>;
        })}
        <button className={mobileMoreOpen || ["knowledge", "contacts", "admin"].includes(tab) ? "active" : ""} onClick={() => setMobileMoreOpen((value) => !value)} aria-expanded={mobileMoreOpen}><MoreHorizontal size={21} strokeWidth={1.9} /><span>Ещё</span></button>
      </nav>

      {loginOpen && <Modal title="Вход в POT" subtitle="Войдите под аккаунтом администратора." onClose={() => setLoginOpen(false)}>
        {!hasSupabaseEnv() ? <div className="setup-note"><Database size={22} /><strong>Supabase ещё не подключён</strong><p>Добавьте URL проекта и публичный ключ в <code>.env.local</code>, затем перезапустите приложение.</p></div> : <form className="form-stack" onSubmit={login}>
          <Field label="Email"><input type="email" autoComplete="username" required value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} placeholder="admin@example.com" /></Field>
          <Field label="Пароль"><input type="password" autoComplete="current-password" required value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} placeholder="Пароль аккаунта" /></Field>
          <button className="button primary full" disabled={loginBusy}>{loginBusy ? "Входим…" : "Войти в рабочее пространство"}<ArrowRight size={16} /></button>
          <p className="form-hint">Регистрация через сайт отключена. Создайте пользователя в Supabase Auth и выдайте ему роль администратора по инструкции в README.</p>
        </form>}
      </Modal>}

      {editor && <EditorModal state={editor} onClose={() => setEditor(null)} onSave={async (value) => { const ok = await saveEntity(editor.kind, value); if (ok) setEditor(null); }} />}
      {toast && <div className="toast"><CheckCircle2 size={17} />{toast}</div>}
    </div>
  );
}

function ArrowDownToLineFallback() {
  return <span className="download-glyph">↓</span>;
}

function Dashboard({ data, onNavigate, loading, connected }: { data: WorkspaceData; onNavigate: (tab: Tab) => void; loading: boolean; connected: boolean }) {
  const stats = [
    { label: "Позиций в прайсе", value: data.priceItems.length, icon: ClipboardList },
    { label: "Правил расчёта", value: data.pricingRules.length, icon: SlidersHorizontal },
    { label: "Инструкций", value: data.helpArticles.length, icon: BookOpen },
    { label: "Контактов", value: data.contacts.length, icon: Phone },
  ];
  const shortcuts: Array<{ title: string; text: string; icon: typeof Calculator; tab: Tab; tag: string }> = [
    { title: "Рассчитать ремонт", text: "Модульный ремонт и аутсорсинг", icon: Calculator, tab: "calculator", tag: "РАСЧЁТ" },
    { title: "Оценить устройство", text: "Состояние, цена и ожидаемая прибыль", icon: Smartphone, tab: "buyback", tag: "ВЫКУП" },
    { title: "Открыть прайс", text: "Работы, расходники и комплектующие", icon: ClipboardList, tab: "prices", tag: "ЦЕНЫ" },
    { title: "Найти инструкцию", text: "Правила мастерской и поставщики", icon: BookOpen, tab: "knowledge", tag: "СПРАВКА" },
  ];
  return <div className="dashboard-grid">
    <section className="welcome-card">
      <div className="welcome-copy">
        <div className="welcome-overline"><span className="welcome-overline-dot" /> РАБОЧЕЕ ПРОСТРАНСТВО PEDANT</div>
        <h2>Инструменты мастерской<br /><span>в одном месте.</span></h2>
        <p>Калькуляторы, прайс и инструкции под рукой. Выберите нужный раздел и продолжайте работу.</p>
        <div className="welcome-actions">
          <button className="button primary" onClick={() => onNavigate("calculator")}>Открыть калькулятор <ArrowRight size={17} /></button>
          <button className="button welcome-secondary" onClick={() => onNavigate("prices")}>Посмотреть прайс</button>
        </div>
      </div>
      <aside className="welcome-summary">
        <div className="welcome-summary-head"><span>СОСТОЯНИЕ ДАННЫХ</span><span className={`summary-status-dot ${connected ? "is-connected" : ""}`} /></div>
        <strong>{connected ? "База синхронизирована" : "Демо-режим"}</strong>
        <p>{connected ? "Изменения доступны на всех устройствах." : "Подключите Supabase, чтобы сохранять общие изменения."}</p>
        <div className="welcome-summary-stats">
          <div><b>{loading ? "—" : data.priceItems.length}</b><span>позиций прайса</span></div>
          <div><b>{loading ? "—" : data.helpArticles.length}</b><span>инструкций</span></div>
        </div>
      </aside>
    </section>

    <section className="stats-grid" aria-label="Сводка справочников">
      {stats.map((stat) => { const Icon = stat.icon; return <div className="stat-card" key={stat.label}><div className="stat-icon"><Icon size={19} strokeWidth={1.9} /></div><div className="stat-value">{loading ? "—" : stat.value}</div><div className="stat-label">{stat.label}</div><span className="stat-arrow"><ArrowUpRight size={16} /></span></div>; })}
    </section>

    <div className="section-heading"><div><div className="eyebrow">БЫСТРЫЙ ДОСТУП</div><h3>Частые действия</h3></div><span className="muted-count">4 инструмента</span></div>
    <section className="shortcut-grid">
      {shortcuts.map((item) => { const Icon = item.icon; return <button key={item.tab} className="shortcut-card" onClick={() => onNavigate(item.tab)}><div className="shortcut-top"><span>{item.tag}</span><ArrowUpRight size={17} /></div><div className="shortcut-icon"><Icon size={23} strokeWidth={1.9} /></div><strong>{item.title}</strong><p>{item.text}</p><div className="shortcut-bottom"><span>Перейти в раздел</span><ArrowRight size={16} /></div></button>; })}
    </section>

    <section className="dashboard-bottom">
      <div className="dashboard-info-card"><div className="info-head"><div className="eyebrow">ТРЕБУЕТ ВНИМАНИЯ</div><Info size={18} /></div><h3>Проверьте незаполненные цены.</h3><p>Стоимость некоторых iPhone-дисплеев и аккумуляторов отсутствует в исходной таблице. Добавьте актуальные значения перед использованием прайса.</p><button className="text-button" onClick={() => onNavigate("prices")}>Открыть прайс <ArrowRight size={16} /></button></div>
      <div className="dashboard-info-card dark-info"><div className="info-head"><div className="eyebrow">АДМИНИСТРИРОВАНИЕ</div><ShieldCheck size={18} /></div><h3>Изменения остаются под контролем.</h3><p>Цены, формулы, справку и контакты можно обновлять через административный раздел.</p><button className="text-button light" onClick={() => onNavigate("admin")}>Управление POT <ArrowRight size={16} /></button></div>
    </section>
  </div>;
}

function CalculatorPage({ data }: { data: WorkspaceData }) {
  const [mode, setMode] = useState<"module" | "outsourcing">("module");
  const [service, setService] = useState("Дисплей");
  const [cost, setCost] = useState("790");
  const [complexity, setComplexity] = useState(false);
  const [risk, setRisk] = useState(false);
  const [original, setOriginal] = useState(true);
  const value = Math.max(0, Number(cost) || 0);
  const config = data.settings.pricing ?? seedData.settings.pricing;
  const result = mode === "module"
    ? calculateModulePrice(data.pricingRules, service, value, { complexity, risk, original }, config)
    : calculateOutsourcePrice(data.pricingRules, value, config);
  const costRatio = result.price > 0 ? value / result.price : 0;
  const rule = data.pricingRules.find((row) => row.kind === (mode === "module" ? "module" : "outsourcing") && (mode === "module" ? row.service_type === service : row.service_type === "Аутсорсинг") && value >= row.price_from && value <= row.price_to);
  return <div className="tool-layout">
    <section className="tool-main-card calculator-card">
      <div className="tool-card-head"><div><div className="eyebrow">КАЛЬКУЛЯТОР / 01</div><h2>Соберите расчёт</h2><p>Пара значений и несколько флажков вместо гадания на калькуляторе.</p></div><div className="tool-head-icon"><Calculator size={23} /></div></div>
      <div className="segmented"><button className={mode === "module" ? "selected" : ""} onClick={() => setMode("module")}>Модульный ремонт</button><button className={mode === "outsourcing" ? "selected" : ""} onClick={() => setMode("outsourcing")}>Аутсорсинг</button></div>
      {mode === "module" && <Field label="Тип ремонта"><select value={service} onChange={(e) => setService(e.target.value)}><option>Дисплей</option><option>Аккумулятор</option><option>Шлейф / плата</option></select></Field>}
      <Field label={mode === "module" ? "Закупочная стоимость запчасти" : "Сумма аутсорса"} help="Укажите сумму в рублях."><div className="money-input"><input type="number" min="0" step="10" value={cost} onChange={(e) => setCost(e.target.value)} /><span>₽</span></div></Field>
      {mode === "module" ? <div className="check-options"><div className="check-options-title">Дополнительные условия</div><ToggleRow title="Сложность ремонта" note="Повышающий коэффициент к работе" checked={complexity} onChange={setComplexity} suffix={`× ${config.complexity ?? 1.2}`} /><ToggleRow title="Риски при ремонте" note="Учёт возможных рисков" checked={risk} onChange={setRisk} suffix={`× ${config.risk ?? 1.15}`} /><ToggleRow title="Оригинальная запчасть" note="Дополнительная наценка" checked={original} onChange={setOriginal} suffix={`× ${config.originalPart ?? 1.25}`} /></div> : <div className="calc-tip"><Info size={17} /><span>Для аутсорса применяется отдельная сетка наценок, затем коэффициент и финальное округление.</span></div>}
      <div className="calculation-foot"><span>Используется правило</span><strong>{rule ? `${money(rule.price_from)} – ${rule.price_to >= 999999 ? "∞" : money(rule.price_to)} · ${rule.markup_type === "fixed" ? `+ ${money(rule.markup)}` : `× ${rule.markup}`}` : "Диапазон не найден"}</strong></div>
    </section>
    <aside className="result-card">
      <div className="result-top"><div className="eyebrow">ИТОГОВАЯ СТОИМОСТЬ</div><span className="result-status"><span /> АВТОРАСЧЁТ</span></div>
      <div className="result-price">{result.error ? "—" : money(result.price)}</div>
      <p className="result-caption">Рекомендуемая цена для клиента</p>
      {result.error ? <div className="result-error"><Info size={17} />{result.error}</div> : <>
        <div className="result-divider" />
        <div className="result-metric"><span>Закупка / аутсорс</span><strong>{money(value)}</strong></div>
        <div className="result-metric"><span>Доля себестоимости</span><strong>{percent(costRatio)}</strong></div>
        <div className="result-metric"><span>Разница до закупки</span><strong>{money(result.price - value)}</strong></div>
        <div className="result-note"><CheckCircle2 size={16} /><span>Расчёт выполнен по текущим правилам POT.</span></div>
      </>}
      <div className="result-decoration">POT<span>.</span></div>
    </aside>
    <div className="formula-explain"><div className="formula-explain-icon"><SlidersHorizontal size={19} /></div><div><strong>Как считается цена</strong><p>{mode === "module" ? "Сначала применяется правило по диапазону закупки. Затем, при необходимости, коэффициенты сложности, риска и оригинальной детали. Результат округляется вверх до заданного шага, после чего добавляется фиксированная сумма." : "Сумма аутсорса умножается на коэффициент выбранного диапазона, корректируется на фиксированную величину, округляется вверх и дополняется финальной суммой."}</p></div></div>
  </div>;
}

function BuybackPage({ settings }: { settings: any }) {
  const [marketPrice, setMarketPrice] = useState("15000");
  const [repair, setRepair] = useState("1800");
  const [resale, setResale] = useState("28000");
  const [wear, setWear] = useState("10");
  const [checks, setChecks] = useState<Record<string, boolean[]>>({});
  const calculation = calculateBuyback({ marketPrice: Number(marketPrice) || 0, wear: (Number(wear) || 0) / 100, repair: Number(repair) || 0, resale: Number(resale) || 0 }, settings);
  const selectedCount = Object.values(checks).flat().filter(Boolean).length;
  // Rebuild a sparse selection without relying on DOM checkbox state.
  const setCheck = (groupKey: string, index: number, checked: boolean) => setChecks((prev) => {
    const length = buybackChecks.find((g) => g.key === groupKey)?.rows.length ?? 0;
    const next = Array.from({ length }, (_, i) => Boolean(prev[groupKey]?.[i]));
    next[index] = checked;
    return { ...prev, [groupKey]: next };
  });
  return <div className="buyback-layout">
    <section className="tool-main-card buyback-checklist">
      <div className="tool-card-head"><div><div className="eyebrow">СОСТОЯНИЕ УСТРОЙСТВА</div><h2>Проверка состояния</h2><p>Отметьте все обнаруженные неисправности и дефекты.</p></div><div className="tool-head-icon coral"><Smartphone size={23} /></div></div>
      <div className="condition-groups">
        {buybackChecks.map((group) => {
          const selected = checks[group.key] ?? [];
          const raw = group.rates.reduce((acc, rate, index) => acc + (selected[index] ? rate : 0), 0);
          const groupSum = Math.min(group.cap, raw);
          return <div className="condition-group" key={group.key}>
            <div className="condition-group-head"><strong>{group.title}</strong><span>{percent(groupSum)} <i>/ {percent(group.cap)}</i></span></div>
            <div className="condition-options">{group.rows.map((row, index) => <label className="condition-option" key={row}><input type="checkbox" checked={Boolean(selected[index])} onChange={(e) => setCheck(group.key, index, e.target.checked)} /><span className="fake-check"><Check size={12} /></span><span>{row}</span><small>{percent(group.rates[index])}</small></label>)}</div>
            <div className="condition-meter"><span style={{ width: `${Math.min(100, groupSum / group.cap * 100)}%` }} /></div>
          </div>;
        })}
      </div>
      <div className="condition-summary"><span>Отмечено дефектов по всем категориям</span><strong>{selectedCount}</strong></div>
      <p className="small-note">В исходной таблице проценты каждой категории рассчитаны отдельно и ограничены своим максимумом. Для формулы цены выкупа отдельно выбирается общий процент износа.</p>
    </section>
    <aside className="buyback-side">
      <div className="tool-main-card buyback-inputs"><div className="eyebrow">ПАРАМЕТРЫ ВЫКУПА</div><h3>Параметры оценки</h3>
        <Field label="Средняя цена по Авито"><MoneyField value={marketPrice} onChange={setMarketPrice} /></Field>
        <Field label="Процент износа" help="Введите значение, которое определили по осмотру."><div className="suffix-input"><input type="number" min="0" max="100" step="1" value={wear} onChange={(e) => setWear(e.target.value)} /><span>%</span></div></Field>
        <Field label="Расходы на ремонт"><MoneyField value={repair} onChange={setRepair} /></Field>
        <Field label="Планируемая цена продажи"><MoneyField value={resale} onChange={setResale} /></Field>
      </div>
      <div className="buyback-result"><div className="eyebrow">МАКСИМАЛЬНАЯ ЦЕНА ВЫКУПА</div><div className="buyback-result-price">{money(calculation.maxBuy)}</div><div className="buyback-result-row"><span>Ожидаемая прибыль</span><strong className={calculation.profit >= 0 ? "positive" : "negative"}>{money(calculation.profit)}</strong></div><div className="buyback-result-row"><span>Резерв по цене Авито</span><strong>{percent(Number(settings.marketReserve ?? 0.05) + Number(settings.marginReserve ?? 0.15))}</strong></div><div className="buyback-warning"><Info size={16} />Сверьте состояние и минимальную рекомендованную цену Авито перед согласованием с клиентом.</div></div>
    </aside>
    <div className="formula-explain"><div className="formula-explain-icon"><Info size={19} /></div><div><strong>Примечание к формуле</strong><p>Максимальная цена выкупа считается из средней цены Авито за вычетом выбранного процента износа, резерва 5% и дополнительного резерва 15%. Прибыль учитывает расходы на ремонт, обработку, комиссию с продажи и платёжную комиссию. Эти коэффициенты доступны для редактирования в админке.</p></div></div>
  </div>;
}

function PricesPage({ data, isAdmin, onNew, onEdit }: { data: WorkspaceData; isAdmin: boolean; onNew: () => void; onEdit: (row: PriceItem) => void }) {
  const categories = ["Все", ...Array.from(new Set(data.priceItems.map((item) => item.category)))];
  const [category, setCategory] = useState("Все");
  const [search, setSearch] = useState("");
  const rows = data.priceItems.filter((item) => (category === "Все" || item.category === category) && `${item.title} ${item.subtitle ?? ""} ${item.category}`.toLowerCase().includes(search.toLowerCase()));
  const groups = Array.from(new Set(rows.map((item) => item.category)));
  return <div className="data-page">
    <div className="toolbar-row"><div className="search-box"><Search size={17} /><input placeholder="Найти услугу или модель…" value={search} onChange={(e) => setSearch(e.target.value)} /><kbd>⌘ K</kbd></div><div className="toolbar-actions">{isAdmin && <button className="button primary" onClick={onNew}><Plus size={16} /> Добавить позицию</button>}<span className="results-count">{rows.length} позиций</span></div></div>
    <div className="filter-chips">{categories.map((item) => <button key={item} className={item === category ? "selected" : ""} onClick={() => setCategory(item)}>{item}</button>)}</div>
    {groups.map((group) => <section className="price-group" key={group}><div className="price-group-heading"><div><div className="eyebrow">КАТЕГОРИЯ ПРАЙСА</div><h3>{group}</h3></div><span>{rows.filter((row) => row.category === group).length} записей</span></div><div className="price-grid">{rows.filter((row) => row.category === group).map((item) => <div className="price-item" key={item.id}><div className="price-item-main"><strong>{item.title}</strong>{item.subtitle && <p>{item.subtitle}</p>}</div><div className={`price-value ${!item.price ? "to-fill" : ""}`}>{item.price || "Нужно заполнить"}</div>{isAdmin && <button className="icon-button edit-price" title="Редактировать" onClick={() => onEdit(item)}><Pencil size={15} /></button>}</div>)}</div></section>)}
    {rows.length === 0 && <div className="empty-state"><Search size={25} /><strong>Ничего не найдено</strong><p>Измените запрос или выберите другую категорию.</p></div>}
    <div className="data-footnote"><Info size={16} /><span>Пустые цены не были указаны в исходной таблице. Они не заменены приблизительными значениями.</span></div>
  </div>;
}

function KnowledgePage({ articles, isAdmin, onNew, onEdit }: { articles: HelpArticle[]; isAdmin: boolean; onNew: () => void; onEdit: (row: HelpArticle) => void }) {
  const [expanded, setExpanded] = useState<string | null>(articles[0]?.id ?? null);
  const [search, setSearch] = useState("");
  const filtered = articles.filter((item) => `${item.title} ${item.category} ${item.body}`.toLowerCase().includes(search.toLowerCase()));
  const groups = Array.from(new Set(filtered.map((item) => item.category)));
  return <div className="knowledge-layout"><div className="toolbar-row"><div className="search-box"><Search size={17} /><input placeholder="Поиск по инструкциям…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>{isAdmin && <button className="button primary" onClick={onNew}><Plus size={16} /> Добавить статью</button>}</div><div className="knowledge-intro"><div className="knowledge-intro-icon"><BookOpen size={22} /></div><div><strong>Рабочая память мастерской</strong><p>Собранные правила и договорённости. Администратор может обновлять их без правок кода.</p></div><div className="knowledge-intro-count">{articles.length.toString().padStart(2,"0")} <span>СТАТЕЙ</span></div></div>{groups.map((group) => <section className="knowledge-group" key={group}><div className="eyebrow">{group}</div>{filtered.filter((item) => item.category === group).map((item) => <article className={`article-card ${expanded === item.id ? "expanded" : ""}`} key={item.id}><button className="article-toggle" onClick={() => setExpanded(expanded === item.id ? null : item.id)}><span className="article-index">{String(item.sort_order).padStart(2,"0")}</span><strong>{item.title}</strong><span className="article-chevron"><ChevronDown size={18} /></span></button>{expanded === item.id && <div className="article-body"><p>{item.body}</p>{isAdmin && <button className="text-button" onClick={() => onEdit(item)}><Pencil size={14} /> Редактировать статью</button>}</div>}</article>)}</section>)}{filtered.length === 0 && <div className="empty-state"><FileText size={24} /><strong>Инструкции не найдены</strong><p>Попробуйте другой запрос.</p></div>}</div>;
}

function ContactsPage({ contacts, isAdmin, onNew, onEdit }: { contacts: ContactItem[]; isAdmin: boolean; onNew: () => void; onEdit: (row: ContactItem) => void }) {
  const icons = [Phone, Send, MapPin, ExternalLink];
  return <div className="contacts-page"><div className="contacts-hero"><div className="eyebrow">СВЯЗЬ С МАСТЕРСКОЙ</div><h2>Связь с командой<br />и нужные адреса.</h2><p>Рабочие контакты и каналы связи, которые всегда под рукой.</p><div className="contacts-hero-mark">P<span>.</span></div></div><div className="contacts-heading"><div><div className="eyebrow">СПРАВОЧНИК КОНТАКТОВ</div><h3>Контакты и точки входа</h3></div>{isAdmin && <button className="button primary" onClick={onNew}><Plus size={16} /> Добавить контакт</button>}</div><div className="contacts-grid">{contacts.map((contact, index) => { const Icon = icons[index % icons.length]; const isLink = Boolean(contact.url); return <div className="contact-card" key={contact.id}><div className="contact-card-icon"><Icon size={20} /></div><div className="contact-content"><span>{contact.label}</span><strong>{contact.value}</strong>{contact.note && <p>{contact.note}</p>}</div><div className="contact-card-actions">{isLink && <a className="icon-button" href={contact.url!} target="_blank" rel="noreferrer" title="Открыть ссылку"><ArrowUpRight size={16} /></a>}{isAdmin && <button className="icon-button" onClick={() => onEdit(contact)} title="Редактировать"><Pencil size={15} /></button>}</div></div>; })}</div><div className="contact-notice"><Info size={17} /><span>Телефон и адрес не были указаны в материалах. Добавьте их через админ-панель, чтобы команда видела актуальную информацию.</span></div></div>;
}

function AdminPage({ data, isAdmin, connected, email, onLogin, onNew, onEdit, onDelete, onSaveSetting }: { data: WorkspaceData; isAdmin: boolean; connected: boolean; email: string | null; onLogin: () => void; onNew: (kind: EditorKind) => void; onEdit: (kind: EditorKind, value: any) => void; onDelete: (kind: EditorKind, id: string) => void; onSaveSetting: (key: string, value: any) => Promise<boolean> }) {
  const [section, setSection] = useState<"prices" | "rules" | "help" | "contacts" | "settings">("prices");
  const labels = { prices: "Цены", rules: "Формулы", help: "Справка", contacts: "Контакты", settings: "Настройки" };
  if (!connected) return <div className="admin-gate"><div className="admin-gate-icon"><Database size={26} /></div><div className="eyebrow">ПЕРВОНАЧАЛЬНАЯ НАСТРОЙКА</div><h2>Сначала подключим<br />рабочую базу.</h2><p>Админ-панель работает через Supabase: авторизация, права доступа и постоянное хранение изменений. В демо-режиме данные доступны только для просмотра.</p><div className="setup-steps"><div><span>01</span><div><strong>Создайте проект Supabase</strong><p>Получите URL проекта и Publishable key.</p></div></div><div><span>02</span><div><strong>Примените SQL-схему</strong><p>Файл <code>supabase/schema.sql</code> создаст таблицы, политики и начальные данные.</p></div></div><div><span>03</span><div><strong>Добавьте администратора</strong><p>Создайте пользователя и выдайте ему роль admin. Команды есть в README.</p></div></div><div><span>04</span><div><strong>Разверните на Vercel</strong><p>Добавьте те же переменные окружения в Project Settings.</p></div></div></div><div className="admin-gate-footer"><span><ShieldCheck size={17} /> RLS защищает редактирование на уровне базы данных</span><a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">Открыть Supabase <ArrowUpRight size={15} /></a></div></div>;
  if (!isAdmin) return <div className="admin-gate"><div className="admin-gate-icon"><LockKeyhole size={25} /></div><div className="eyebrow">ЗАКРЫТЫЙ РАЗДЕЛ</div><h2>Только для<br />администраторов.</h2><p>{email ? `Аккаунт ${email} авторизован, но ему не выдана роль администратора.` : "Войдите в аккаунт администратора, чтобы управлять данными POT."}</p><button className="button primary" onClick={onLogin}>{email ? "Проверить доступ" : "Войти в аккаунт"}<ArrowRight size={16} /></button></div>;
  return <div className="admin-page"><div className="admin-welcome"><div><div className="eyebrow">АДМИНИСТРАТОР / {email}</div><h2>Здесь меняется<br /><span>вся система.</span></h2><p>Правки сохраняются в Supabase и становятся доступны всей команде.</p></div><div className="admin-shield"><ShieldCheck size={46} /><span>ЗАЩИЩЁННЫЙ<br />ДОСТУП</span></div></div><div className="admin-tabs">{(Object.keys(labels) as Array<keyof typeof labels>).map((key) => <button className={section === key ? "active" : ""} key={key} onClick={() => setSection(key)}>{labels[key]}</button>)}</div>
    {section === "prices" && <AdminList title="Позиции прайса" description="Редактируйте цены и описания услуг, запчастей и расходников." kind="price" rows={data.priceItems} onNew={() => onNew("price")} onEdit={(row) => onEdit("price", row)} onDelete={onDelete} render={(row: PriceItem) => <><div><strong>{row.title}</strong><small>{row.category}{row.subtitle ? ` · ${row.subtitle}` : ""}</small></div><b>{row.price || "Не задано"}</b></>} />}
    {section === "rules" && <AdminList title="Диапазоны наценки" description="Числовые диапазоны используются калькулятором ремонта и аутсорса." kind="rule" rows={data.pricingRules} onNew={() => onNew("rule")} onEdit={(row) => onEdit("rule", row)} onDelete={onDelete} render={(row: PricingRule) => <><div><strong>{row.service_type} · {row.kind === "module" ? "Модульный" : "Аутсорс"}</strong><small>{money(row.price_from)} — {row.price_to >= 999999 ? "∞" : money(row.price_to)}</small></div><b>{row.markup_type === "fixed" ? `+ ${money(row.markup)}` : `× ${row.markup}`}</b></>} />}
    {section === "help" && <AdminList title="Статьи базы знаний" description="Правила мастерской, поставщики и инструкции для команды." kind="help" rows={data.helpArticles} onNew={() => onNew("help")} onEdit={(row) => onEdit("help", row)} onDelete={onDelete} render={(row: HelpArticle) => <><div><strong>{row.title}</strong><small>{row.category} · {row.body.slice(0, 76)}{row.body.length > 76 ? "…" : ""}</small></div><b>#{row.sort_order}</b></>} />}
    {section === "contacts" && <AdminList title="Контактные данные" description="Номера, адреса, рабочие ссылки и подписи." kind="contact" rows={data.contacts} onNew={() => onNew("contact")} onEdit={(row) => onEdit("contact", row)} onDelete={onDelete} render={(row: ContactItem) => <><div><strong>{row.label}</strong><small>{row.value}{row.note ? ` · ${row.note}` : ""}</small></div><b>{row.url ? "Ссылка" : "Текст"}</b></>} />}
    {section === "settings" && <SettingsEditor settings={data.settings} onSave={onSaveSetting} />}
  </div>;
}

function AdminList({ title, description, kind, rows, onNew, onEdit, onDelete, render }: { title: string; description: string; kind: EditorKind; rows: any[]; onNew: () => void; onEdit: (row: any) => void; onDelete: (kind: EditorKind, id: string) => void; render: (row: any) => ReactNode }) {
  return <section className="admin-list-panel"><div className="admin-list-head"><div><h3>{title}</h3><p>{description}</p></div><button className="button primary" onClick={onNew}><Plus size={15} /> Добавить</button></div><div className="admin-record-list">{rows.map((row) => <div className="admin-record" key={row.id}><div className="admin-record-info">{render(row)}</div><div className="admin-record-actions"><button className="icon-button" onClick={() => onEdit(row)} title="Редактировать"><Pencil size={15} /></button><button className="icon-button danger" onClick={() => { if (window.confirm("Удалить эту запись?")) onDelete(kind, row.id); }} title="Удалить"><Trash2 size={15} /></button></div></div>)}{rows.length === 0 && <div className="empty-state compact"><strong>Пока пусто</strong><p>Добавьте первую запись.</p></div>}</div></section>;
}

function SettingsEditor({ settings, onSave }: { settings: Record<string, any>; onSave: (key: string, value: any) => Promise<boolean> }) {
  const [pricing, setPricing] = useState(JSON.stringify(settings.pricing ?? seedData.settings.pricing, null, 2));
  const [buyback, setBuyback] = useState(JSON.stringify(settings.buyback ?? seedData.settings.buyback, null, 2));
  const [notice, setNotice] = useState(String(settings.notice ?? seedData.settings.notice));
  const [brand, setBrand] = useState(JSON.stringify(settings.brand ?? seedData.settings.brand, null, 2));
  const [error, setError] = useState("");
  const saveJson = async (key: string, text: string) => {
    try { const parsed = JSON.parse(text); setError(""); return await onSave(key, parsed); }
    catch { setError(`Проверьте JSON в разделе «${key}»: есть синтаксическая ошибка.`); return false; }
  };
  return <section className="settings-panel"><div className="admin-list-head"><div><h3>Глобальные настройки</h3><p>Коэффициенты калькулятора, правила выкупа и данные бренда.</p></div></div>{error && <div className="inline-error">{error}</div>}<div className="settings-grid"><div className="settings-card"><div className="settings-card-head"><SlidersHorizontal size={17} /><strong>Формулы модульного ремонта</strong></div><p>Коэффициенты сложности, риска, оригинальной детали, округление и финальная сумма.</p><textarea className="json-editor" spellCheck={false} value={pricing} onChange={(e) => setPricing(e.target.value)} /><button className="button primary" onClick={() => saveJson("pricing", pricing)}><Check size={15} /> Сохранить формулу</button></div><div className="settings-card"><div className="settings-card-head"><TrendingUp size={17} /><strong>Формула выкупа</strong></div><p>Резервы, затраты на обработку, комиссии и платёжные расходы.</p><textarea className="json-editor" spellCheck={false} value={buyback} onChange={(e) => setBuyback(e.target.value)} /><button className="button primary" onClick={() => saveJson("buyback", buyback)}><Check size={15} /> Сохранить формулу</button></div><div className="settings-card"><div className="settings-card-head"><Settings2 size={17} /><strong>Данные бренда</strong></div><p>Название и подпись рабочего пространства. Формат JSON.</p><textarea className="json-editor short" spellCheck={false} value={brand} onChange={(e) => setBrand(e.target.value)} /><button className="button secondary" onClick={() => saveJson("brand", brand)}><Check size={15} /> Сохранить бренд</button></div><div className="settings-card"><div className="settings-card-head"><FileText size={17} /><strong>Объявление для команды</strong></div><p>Текст уведомления, отображаемый в рабочем пространстве.</p><textarea className="text-editor" value={notice} onChange={(e) => setNotice(e.target.value)} /><button className="button secondary" onClick={() => onSave("notice", notice)}><Check size={15} /> Сохранить сообщение</button></div></div></section>;
}

function EditorModal({ state, onClose, onSave }: { state: EditorState; onClose: () => void; onSave: (value: any) => Promise<void> }) {
  const [value, setValue] = useState<Record<string, any>>({ ...state.value });
  const [busy, setBusy] = useState(false);
  const update = (key: string, next: any) => setValue((prev: Record<string, any>) => ({ ...prev, [key]: next }));
  const submit = async (event: FormEvent) => { event.preventDefault(); setBusy(true); await onSave(value); setBusy(false); };
  const title = ({ price: "Позиция прайса", rule: "Правило расчёта", help: "Статья базы знаний", contact: "Контакт" } as const)[state.kind];
  return <Modal title={title} subtitle="Изменения сохраняются в общей базе POT." onClose={onClose} wide>
    <form className="form-stack editor-form" onSubmit={submit}>
      {state.kind === "price" && <>
        <Field label="Категория"><input required value={value.category ?? ""} onChange={(e) => update("category", e.target.value)} placeholder="Например, iPhone · дисплеи" /></Field>
        <Field label="Название позиции"><input required value={value.title ?? ""} onChange={(e) => update("title", e.target.value)} /></Field>
        <Field label="Цена"><input value={value.price ?? ""} onChange={(e) => update("price", e.target.value)} placeholder="Например, 2 500 ₽" /></Field>
        <Field label="Описание / вариант"><textarea rows={3} value={value.subtitle ?? ""} onChange={(e) => update("subtitle", e.target.value)} /></Field>
        <Field label="Порядок сортировки"><input type="number" value={value.sort_order ?? 0} onChange={(e) => update("sort_order", Number(e.target.value))} /></Field>
      </>}
      {state.kind === "rule" && <>
        <div className="form-two"><Field label="Тип расчёта"><select value={value.kind} onChange={(e) => update("kind", e.target.value)}><option value="module">Модульный</option><option value="outsourcing">Аутсорсинг</option></select></Field><Field label="Тип ремонта"><input required value={value.service_type} onChange={(e) => update("service_type", e.target.value)} placeholder="Дисплей" /></Field></div>
        <div className="form-two"><Field label="От, ₽"><input required type="number" value={value.price_from} onChange={(e) => update("price_from", Number(e.target.value))} /></Field><Field label="До, ₽"><input required type="number" value={value.price_to} onChange={(e) => update("price_to", Number(e.target.value))} /></Field></div>
        <div className="form-two"><Field label="Значение наценки"><input required type="number" step="0.01" value={value.markup} onChange={(e) => update("markup", Number(e.target.value))} /></Field><Field label="Тип наценки"><select value={value.markup_type} onChange={(e) => update("markup_type", e.target.value)}><option value="fixed">Фиксированная сумма (₽)</option><option value="coefficient">Коэффициент (×)</option></select></Field></div>
        <Field label="Порядок сортировки"><input type="number" value={value.sort_order ?? 0} onChange={(e) => update("sort_order", Number(e.target.value))} /></Field>
      </>}
      {state.kind === "help" && <>
        <Field label="Раздел"><input required value={value.category ?? ""} onChange={(e) => update("category", e.target.value)} placeholder="Доставка" /></Field>
        <Field label="Заголовок"><input required value={value.title ?? ""} onChange={(e) => update("title", e.target.value)} /></Field>
        <Field label="Текст инструкции"><textarea rows={8} required value={value.body ?? ""} onChange={(e) => update("body", e.target.value)} /></Field>
        <Field label="Порядок сортировки"><input type="number" value={value.sort_order ?? 0} onChange={(e) => update("sort_order", Number(e.target.value))} /></Field>
      </>}
      {state.kind === "contact" && <>
        <Field label="Название контакта"><input required value={value.label ?? ""} onChange={(e) => update("label", e.target.value)} placeholder="Основной телефон" /></Field>
        <Field label="Значение"><input required value={value.value ?? ""} onChange={(e) => update("value", e.target.value)} placeholder="+7… или @username" /></Field>
        <Field label="Ссылка"><input value={value.url ?? ""} onChange={(e) => update("url", e.target.value)} placeholder="https://…" /></Field>
        <Field label="Подпись"><input value={value.note ?? ""} onChange={(e) => update("note", e.target.value)} /></Field>
        <Field label="Порядок сортировки"><input type="number" value={value.sort_order ?? 0} onChange={(e) => update("sort_order", Number(e.target.value))} /></Field>
      </>}
      <div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Отмена</button><button type="submit" className="button primary" disabled={busy}>{busy ? "Сохраняем…" : "Сохранить"}<Check size={16} /></button></div>
    </form>
  </Modal>;
}

function Modal({ title, subtitle, onClose, children, wide = false }: { title: string; subtitle?: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><div className={`modal-card ${wide ? "wide" : ""}`} role="dialog" aria-modal="true"><div className="modal-head"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-button" onClick={onClose}><X size={19} /></button></div>{children}</div></div>;
}

function Field({ label, help, children }: { label: string; help?: string; children: ReactNode }) {
  return <label className="field"><span className="field-label">{label}</span>{children}{help && <small>{help}</small>}</label>;
}

function ToggleRow({ title, note, checked, onChange, suffix }: { title: string; note: string; checked: boolean; onChange: (value: boolean) => void; suffix: string }) {
  return <label className="toggle-row"><span className={`switch ${checked ? "on" : ""}`}><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /><i /></span><span className="toggle-copy"><strong>{title}</strong><small>{note}</small></span><b>{suffix}</b></label>;
}

function MoneyField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <div className="money-input"><input type="number" min="0" step="100" value={value} onChange={(e) => onChange(e.target.value)} /><span>₽</span></div>;
}
