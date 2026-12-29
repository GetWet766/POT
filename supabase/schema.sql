-- POT · Pedant our table
-- Run once in Supabase SQL Editor. Then invite your account in Authentication > Users
-- and promote it with: update public.profiles set is_admin = true where id = (select id from auth.users where email = 'you@example.com');

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_pot_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and is_admin = true);
$$;

create table if not exists public.pricing_rules (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('module','outsourcing')),
  service_type text not null,
  price_from numeric not null default 0,
  price_to numeric not null default 999999,
  markup numeric not null,
  markup_type text not null check (markup_type in ('fixed','coefficient')),
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.price_items (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  title text not null,
  subtitle text,
  price text,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.help_articles (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  title text not null,
  body text not null,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  value text not null,
  url text,
  note text,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.pricing_rules enable row level security;
alter table public.price_items enable row level security;
alter table public.help_articles enable row level security;
alter table public.contacts enable row level security;
alter table public.app_settings enable row level security;

drop policy if exists "profiles_read_self" on public.profiles;
create policy "profiles_read_self" on public.profiles for select to authenticated using (id = auth.uid());

do $$
declare t text;
begin
  foreach t in array array['pricing_rules','price_items','help_articles','contacts','app_settings'] loop
    execute format('drop policy if exists "public_read_%s" on public.%I', t, t);
    execute format('create policy "public_read_%s" on public.%I for select to anon, authenticated using (true)', t, t);
    execute format('drop policy if exists "admin_insert_%s" on public.%I', t, t);
    execute format('create policy "admin_insert_%s" on public.%I for insert to authenticated with check (public.is_pot_admin())', t, t);
    execute format('drop policy if exists "admin_update_%s" on public.%I', t, t);
    execute format('create policy "admin_update_%s" on public.%I for update to authenticated using (public.is_pot_admin()) with check (public.is_pot_admin())', t, t);
    execute format('drop policy if exists "admin_delete_%s" on public.%I', t, t);
    execute format('create policy "admin_delete_%s" on public.%I for delete to authenticated using (public.is_pot_admin())', t, t);
  end loop;
end $$;

grant select on public.pricing_rules, public.price_items, public.help_articles, public.contacts, public.app_settings to anon, authenticated;
grant insert, update, delete on public.pricing_rules, public.price_items, public.help_articles, public.contacts, public.app_settings to authenticated;
grant select on public.profiles to authenticated;

-- Seed data is inserted once. Existing edits are never overwritten by rerunning this file.
do $$
begin
  if not exists (select 1 from public.pricing_rules) then
    insert into public.pricing_rules (kind,service_type,price_from,price_to,markup,markup_type,sort_order) values
    ('module','Дисплей',0,1500,3300,'fixed',1),('module','Дисплей',1500,3200,3500,'fixed',2),('module','Дисплей',3200,7000,1.75,'coefficient',3),('module','Дисплей',7000,8500,1.65,'coefficient',4),('module','Дисплей',8500,9500,1.6,'coefficient',5),('module','Дисплей',9500,15000,1.5,'coefficient',6),('module','Дисплей',15000,999999,1.35,'coefficient',7),
    ('module','Аккумулятор',0,2000,2800,'fixed',8),('module','Аккумулятор',2000,2300,2.6,'coefficient',9),('module','Аккумулятор',2300,2700,2.5,'coefficient',10),('module','Аккумулятор',2700,3200,2.4,'coefficient',11),('module','Аккумулятор',3200,5000,2.3,'coefficient',12),('module','Аккумулятор',5000,7000,2.2,'coefficient',13),('module','Аккумулятор',7000,8500,2.1,'coefficient',14),('module','Аккумулятор',8500,9500,2,'coefficient',15),('module','Аккумулятор',9500,15000,1.9,'coefficient',16),('module','Аккумулятор',15000,999999,1.8,'coefficient',17),
    ('module','Шлейф / плата',0,2000,2800,'fixed',18),('module','Шлейф / плата',2000,2300,2.5,'coefficient',19),('module','Шлейф / плата',2300,2700,2.4,'coefficient',20),('module','Шлейф / плата',2700,3200,2.3,'coefficient',21),('module','Шлейф / плата',3200,5000,2.2,'coefficient',22),('module','Шлейф / плата',5000,7000,2.1,'coefficient',23),('module','Шлейф / плата',7000,8500,2,'coefficient',24),('module','Шлейф / плата',8500,9500,1.9,'coefficient',25),('module','Шлейф / плата',9500,15000,1.8,'coefficient',26),('module','Шлейф / плата',15000,999999,1.8,'coefficient',27),
    ('outsourcing','Аутсорсинг',0,2000,2000,'fixed',28),('outsourcing','Аутсорсинг',2000,2300,2.4,'coefficient',29),('outsourcing','Аутсорсинг',2300,2700,2.3,'coefficient',30),('outsourcing','Аутсорсинг',2700,3200,2.2,'coefficient',31),('outsourcing','Аутсорсинг',3200,5000,2.1,'coefficient',32),('outsourcing','Аутсорсинг',5000,7000,2,'coefficient',33),('outsourcing','Аутсорсинг',7000,8500,1.9,'coefficient',34),('outsourcing','Аутсорсинг',8500,9500,1.75,'coefficient',35),('outsourcing','Аутсорсинг',9500,15000,1.65,'coefficient',36),('outsourcing','Аутсорсинг',15000,999999,1.45,'coefficient',37);
  end if;

  if not exists (select 1 from public.price_items) then
    insert into public.price_items (category,title,subtitle,price,sort_order) values
    ('Ноутбуки Windows','Чистка и замена термопасты',null,'По прайсу',1),('Ноутбуки Windows','Программный ремонт',null,'По прайсу',2),('Ноутбуки Windows','Замена SSD и оперативной памяти',null,'Разбор / сбор по прайсу; если нет — ищем похожую работу',3),('Ноутбуки Windows','Замена матрицы',null,'По прайсу; если нет — ищем похожую работу',4),('Ноутбуки Windows','Работы по корпусу без деталей',null,'Индивидуально, исходя из сложности и времени',5),('Ноутбуки Windows','Пайка',null,'Индивидуально, исходя из сложности и времени',6),('Ноутбуки Windows','Фазовый переход',null,'5 000 ₽',7),
    ('ПК','Чистка и замена термопасты',null,'3 500 ₽',8),('ПК','Программный ремонт Windows',null,'2 500 ₽',9),('ПК','Программный ремонт macOS',null,'3 500 ₽',10),('ПК','Замена комплектующих',null,'590 ₽',11),('ПК','Полная сборка компьютера',null,'3 000 ₽',12),('ПК','Фазовый переход',null,'7 000 ₽',13),
    ('PS5','Замена датчика Hall (TMR)',null,'1 700 ₽',14),('PS5','Замена стика',null,'300 ₽',15),('PS5','Замена разъёма геймпада',null,'1 700 ₽',16),('PS5','Замена аккумулятора геймпада',null,'2 400 ₽',17),('PS5','Чистка консоли',null,'1 900 ₽',18),('PS5','Замена термопасты / прокладок',null,'2 900 ₽',19),('PS5','Замена жидкого металла',null,'4 900 ₽',20),('PS5','Замена разъёма консоли',null,'4 900 ₽',21),
    ('Стёкла','Remax / Supglass · синее',null,'1 490 ₽',22),('Стёкла','Remax / Supglass · зелёное',null,'1 790 ₽',23),('Стёкла','Remax · оранжевое',null,'1 690 ₽',24),('Стёкла','Remax · ультратонкое',null,'1 290 ₽',25),('Стёкла','Remax · голубое',null,'1 290 ₽',26),('Плёнки','Про',null,'1 590 ₽',27),('Плёнки','Антишпион',null,'1 790 ₽',28);
    insert into public.price_items (category,title,subtitle,price,sort_order)
    select 'iPhone · дисплеи', model, 'Копия / A+ / оригинальная матрица / ORIG — заполнить цены', null, 100 + ord
    from unnest(array['X','XR','XS','XS Max','11','11 Pro','11 Pro Max','12','12 Mini','12 Pro','12 Pro Max','13','13 Mini','13 Pro','13 Pro Max','14','14 Plus','14 Pro','14 Pro Max','15','15 Plus','15 Pro','15 Pro Max','16','16 Plus','16 Pro','16 Pro Max','16e']) with ordinality as models(model, ord);
    insert into public.price_items (category,title,subtitle,price,sort_order)
    select 'iPhone · аккумуляторы', model, 'ORIG = закупочная цена АКБ × 2,5; цены обычной версии и PLUS заполнить в админке', null, 200 + ord
    from unnest(array['X','XR','XS','XS Max','11','11 Pro','11 Pro Max','12 / 12 Pro','12 Mini','12 Pro Max','13','13 Mini','13 Pro','13 Pro Max','14','14 Plus','14 Pro','14 Pro Max','15','15 Plus','15 Pro','15 Pro Max','16','16 Plus','16 Pro','16 Pro Max','16e']) with ordinality as models(model, ord);
  end if;

  if not exists (select 1 from public.help_articles) then
    insert into public.help_articles (category,title,body,sort_order) values
    ('Запчасти','Подбор дисплеев для Android','Samsung: оригинальные дисплеи — SP в MEMS или SP в MOBA. Xiaomi: SP в MOBA / SP MEMS, затем OR в MOBA или 100% оригинал в TAG GSM. Для остальных брендов: OR в MOBA или 100% оригинал в TAG GSM. Копии для Samsung не ставим; исключение — только по настойчивой просьбе клиента и без гарантии.',1),
    ('Запчасти','Аккумуляторы для Android','Samsung, Huawei, Honor и Xiaomi: SP, VoltPack (MEMS), JCID (MOBA). Остальные модели: VoltPack (MEMS) или Премиум (MOBA). Остальные запчасти — MOBA премиум.',2),
    ('Переклейка и пайка','Правила приёма на переклейку','Берём в работу только iPhone и Samsung серий S и A. Для остальных устройств переклейка обычно невыгодна, клиенту предлагаем замену дисплея. Стоимость называем по прайсу замены стекла. До приёма уточняем у MOS LCD срок выполнения. iPhone ниже X не принимаем: нет стекла.',3),
    ('Запчасти','iPhone: дисплеи, шлейфы и аккумуляторы','Если у MEMS нет нужного дисплея, пишем в MOS LCD. Порядок просмотра запчастей для шлейфов iPhone: MEMS → MOS LCD → MOBA → GreenSpark → Liberty. Варианты аккумуляторов PLUS из памятки: Foxconn MEMS, оригинальный MEMS, Box MOS. Для аккумулятора ORIG закупочную цену АКБ умножаем на 2,5.',8),
    ('Переклейка и пайка','Пайка на аутсорсе','Пайку передаём Микаэлю (40 лет Победы). Перед передачей уточняем стоимость и вносим её в калькулятор как аутсорсинг.',9),
    ('Доставка','Заказы у MOBA','Выбираем вариант «Моба Экспресс» за 300 ₽. Для ТЦ «Сыр» выбираем адрес «им. Героя Пешкова, 14», в комментарии указываем: «Конгрессная 20/1, Педант». Заказы оформляем по будням до 10:00 и до 15:00. Оплата наличными курьеру — доплата 200 ₽.',4),
    ('Доставка','GreenSpark и Liberty','GreenSpark: заказ через Telegram / MAX, по будням до 10:30 и до 14:30, оплата наличными курьеру. Liberty: заказ через сайт, общение через VK или MAX; заказы по будням в любое время, минимальная сумма 1 000 ₽, доплата за оплату курьеру наличными — 100 ₽. При стоимости одной работы выше 13 900 ₽ можно вызвать курьера, если клиент не хочет ждать. Для работ дешевле 13 900 ₽ за срочность добавляем 1 000 ₽.',5),
    ('Дополнительно','Скидка при замене дисплея','При замене дисплея можно сделать скидку 500 ₽ на стекло или плёнку.',6),
    ('Выкуп','Как оценивать устройство','1. Провести внешний осмотр и выявить механические дефекты. 2. Проверить работу основных узлов по чек-листу. 3. Определить среднюю стоимость б/у устройства через оценку Авито и брать минимальную рекомендованную цену. 4. Рассчитать цену выкупа и согласовать её с клиентом. Вопросы по выкупу: @okkpedantnsk.',7);
  end if;

  if not exists (select 1 from public.contacts) then
    insert into public.contacts (label,value,url,note,sort_order) values
    ('Вопросы по выкупу','@okkpedantnsk','https://t.me/okkpedantnsk','Контакт указан в рабочей памятке',1),
    ('Основной телефон','Добавить номер',null,'Заполните в админке',2),
    ('Адрес мастерской','Добавить адрес',null,'Заполните в админке',3);
  end if;

  insert into public.app_settings (key,value) values
    ('brand','{"title":"POT","subtitle":"Pedant our table","location":"Мастерская Pedant"}'::jsonb),
    ('pricing','{"complexity":1.2,"risk":1.15,"originalPart":1.25,"roundingStep":100,"finalAddition":590,"outsourcingMultiplier":1.1,"outsourcingSubtract":10,"outsourcingRoundingStep":100,"outsourcingAddition":590}'::jsonb),
    ('buyback','{"marketReserve":0.05,"marginReserve":0.15,"handlingFee":1000,"noRepairHandlingFee":1000,"saleCommission":0.06,"paymentFee":0.01}'::jsonb),
    ('notice','"Внутренний инструмент мастерской. Перед расчётом проверьте актуальность прайса и наличие запчастей."'::jsonb)
  on conflict (key) do nothing;
end $$;
