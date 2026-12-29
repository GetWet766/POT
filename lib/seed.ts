import type { WorkspaceData, PricingRule, PriceItem, HelpArticle, ContactItem } from "./types";

const rules: PricingRule[] = [];
let n = 1;
function addRules(kind: PricingRule["kind"], type: string, rows: Array<[number, number, number, "fixed" | "coefficient"]>) {
  for (const [from, to, markup, markupType] of rows) {
    rules.push({ id: `seed-rule-${n}`, kind, service_type: type, price_from: from, price_to: to, markup, markup_type: markupType, sort_order: n++ });
  }
}

addRules("module", "Дисплей", [
  [0,1500,3300,"fixed"],[1500,3200,3500,"fixed"],[3200,7000,1.75,"coefficient"],[7000,8500,1.65,"coefficient"],[8500,9500,1.6,"coefficient"],[9500,15000,1.5,"coefficient"],[15000,999999,1.35,"coefficient"]
]);
addRules("module", "Аккумулятор", [
  [0,2000,2800,"fixed"],[2000,2300,2.6,"coefficient"],[2300,2700,2.5,"coefficient"],[2700,3200,2.4,"coefficient"],[3200,5000,2.3,"coefficient"],[5000,7000,2.2,"coefficient"],[7000,8500,2.1,"coefficient"],[8500,9500,2,"coefficient"],[9500,15000,1.9,"coefficient"],[15000,999999,1.8,"coefficient"]
]);
addRules("module", "Шлейф / плата", [
  [0,2000,2800,"fixed"],[2000,2300,2.5,"coefficient"],[2300,2700,2.4,"coefficient"],[2700,3200,2.3,"coefficient"],[3200,5000,2.2,"coefficient"],[5000,7000,2.1,"coefficient"],[7000,8500,2,"coefficient"],[8500,9500,1.9,"coefficient"],[9500,15000,1.8,"coefficient"],[15000,999999,1.8,"coefficient"]
]);
addRules("outsourcing", "Аутсорсинг", [
  [0,2000,2000,"fixed"],[2000,2300,2.4,"coefficient"],[2300,2700,2.3,"coefficient"],[2700,3200,2.2,"coefficient"],[3200,5000,2.1,"coefficient"],[5000,7000,2,"coefficient"],[7000,8500,1.9,"coefficient"],[8500,9500,1.75,"coefficient"],[9500,15000,1.65,"coefficient"],[15000,999999,1.45,"coefficient"]
]);

const prices: PriceItem[] = [];
let p = 1;
function price(category: string, title: string, value: string | null, subtitle: string | null = null) {
  prices.push({ id: `seed-price-${p}`, category, title, subtitle, price: value, sort_order: p++ });
}
for (const model of ["X","XR","XS","XS Max","11","11 Pro","11 Pro Max","12","12 Mini","12 Pro","12 Pro Max","13","13 Mini","13 Pro","13 Pro Max","14","14 Plus","14 Pro","14 Pro Max","15","15 Plus","15 Pro","15 Pro Max","16","16 Plus","16 Pro","16 Pro Max","16e"]) {
  price("iPhone · дисплеи", model, null, "Копия / A+ / оригинальная матрица / ORIG — заполнить цены в админке");
}
for (const model of ["X","XR","XS","XS Max","11","11 Pro","11 Pro Max","12 / 12 Pro","12 Mini","12 Pro Max","13","13 Mini","13 Pro","13 Pro Max","14","14 Plus","14 Pro","14 Pro Max","15","15 Plus","15 Pro","15 Pro Max","16","16 Plus","16 Pro","16 Pro Max","16e"]) {
  price("iPhone · аккумуляторы", model, null, "ORIG = закупочная цена АКБ × 2,5; цены обычной версии и PLUS заполнить в админке");
}
// Add the explicit rows separately to keep the seed readable and type-safe.
const fixedPriceRows: Array<[string,string,string]> = [
  ["Ноутбуки Windows","Чистка и замена термопасты","По прайсу"],["Ноутбуки Windows","Программный ремонт","По прайсу"],["Ноутбуки Windows","Замена SSD и оперативной памяти","Разбор / сбор по прайсу; если нет — ищем похожую работу"],["Ноутбуки Windows","Замена матрицы","По прайсу; если нет — ищем похожую работу"],["Ноутбуки Windows","Работы по корпусу без деталей","Индивидуально, исходя из сложности и времени"],["Ноутбуки Windows","Пайка","Индивидуально, исходя из сложности и времени"],["Ноутбуки Windows","Фазовый переход","5 000 ₽"],
  ["ПК","Чистка и замена термопасты","3 500 ₽"],["ПК","Программный ремонт Windows","2 500 ₽"],["ПК","Программный ремонт macOS","3 500 ₽"],["ПК","Замена комплектующих","590 ₽"],["ПК","Полная сборка компьютера","3 000 ₽"],["ПК","Фазовый переход","7 000 ₽"],
  ["PS5","Замена датчика Hall (TMR)","1 700 ₽"],["PS5","Замена стика","300 ₽"],["PS5","Замена разъёма геймпада","1 700 ₽"],["PS5","Замена аккумулятора геймпада","2 400 ₽"],["PS5","Чистка консоли","1 900 ₽"],["PS5","Замена термопасты / прокладок","2 900 ₽"],["PS5","Замена жидкого металла","4 900 ₽"],["PS5","Замена разъёма консоли","4 900 ₽"],
  ["Стёкла","Remax / Supglass · синее","1 490 ₽"],["Стёкла","Remax / Supglass · зелёное","1 790 ₽"],["Стёкла","Remax · оранжевое","1 690 ₽"],["Стёкла","Remax · ультратонкое","1 290 ₽"],["Стёкла","Remax · голубое","1 290 ₽"],["Плёнки","Про","1 590 ₽"],["Плёнки","Антишпион","1 790 ₽"]
];
for (const row of fixedPriceRows) price(row[0], row[1], row[2]);

const help: HelpArticle[] = [
  { id: "seed-help-1", category: "Запчасти", title: "Подбор дисплеев для Android", body: "Samsung: оригинальные дисплеи — SP в MEMS или SP в MOBA. Xiaomi: SP в MOBA / SP MEMS, затем OR в MOBA или 100% оригинал в TAG GSM. Для остальных брендов: OR в MOBA или 100% оригинал в TAG GSM. Копии для Samsung не ставим; исключение — только по настойчивой просьбе клиента и без гарантии.", sort_order: 1 },
  { id: "seed-help-2", category: "Запчасти", title: "Аккумуляторы для Android", body: "Samsung, Huawei, Honor и Xiaomi: SP, VoltPack (MEMS), JCID (MOBA). Остальные модели: VoltPack (MEMS) или Премиум (MOBA). Остальные запчасти — MOBA премиум.", sort_order: 2 },
  { id: "seed-help-3", category: "Переклейка и пайка", title: "Правила приёма на переклейку", body: "Берём в работу только iPhone и Samsung серий S и A. Для остальных устройств переклейка обычно невыгодна, клиенту предлагаем замену дисплея. Стоимость называем по прайсу замены стекла. До приёма уточняем у MOS LCD срок выполнения. iPhone ниже X не принимаем: нет стекла.", sort_order: 3 },
  { id: "seed-help-8", category: "Запчасти", title: "iPhone: дисплеи, шлейфы и аккумуляторы", body: "Если у MEMS нет нужного дисплея, пишем в MOS LCD. Порядок просмотра запчастей для шлейфов iPhone: MEMS → MOS LCD → MOBA → GreenSpark → Liberty. Варианты аккумуляторов PLUS из памятки: Foxconn MEMS, оригинальный MEMS, Box MOS. Для аккумулятора ORIG закупочную цену АКБ умножаем на 2,5.", sort_order: 8 },
  { id: "seed-help-9", category: "Переклейка и пайка", title: "Пайка на аутсорсе", body: "Пайку передаём Микаэлю (40 лет Победы). Перед передачей уточняем стоимость и вносим её в калькулятор как аутсорсинг.", sort_order: 9 },
  { id: "seed-help-4", category: "Доставка", title: "Заказы у MOBA", body: "Выбираем вариант «Моба Экспресс» за 300 ₽. Для ТЦ «Сыр» выбираем адрес «им. Героя Пешкова, 14», в комментарии указываем: «Конгрессная 20/1, Педант». Заказы оформляем по будням до 10:00 и до 15:00. Оплата наличными курьеру — доплата 200 ₽.", sort_order: 4 },
  { id: "seed-help-5", category: "Доставка", title: "GreenSpark и Liberty", body: "GreenSpark: заказ через Telegram / MAX, по будням до 10:30 и до 14:30, оплата наличными курьеру. Liberty: заказ через сайт, общение через VK или MAX; заказы по будням в любое время, минимальная сумма 1 000 ₽, доплата за оплату курьеру наличными — 100 ₽. При стоимости одной работы выше 13 900 ₽ можно вызвать курьера, если клиент не хочет ждать. Для работ дешевле 13 900 ₽ за срочность добавляем 1 000 ₽.", sort_order: 5 },
  { id: "seed-help-6", category: "Дополнительно", title: "Скидка при замене дисплея", body: "При замене дисплея можно сделать скидку 500 ₽ на стекло или плёнку.", sort_order: 6 },
  { id: "seed-help-7", category: "Выкуп", title: "Как оценивать устройство", body: "1. Провести внешний осмотр и выявить механические дефекты. 2. Проверить работу основных узлов по чек-листу. 3. Определить среднюю стоимость б/у устройства через оценку Авито и брать минимальную рекомендованную цену. 4. Рассчитать цену выкупа и согласовать её с клиентом. Вопросы по выкупу: @okkpedantnsk.", sort_order: 7 },
];

const contacts: ContactItem[] = [
  { id: "seed-contact-1", label: "Вопросы по выкупу", value: "@okkpedantnsk", url: "https://t.me/okkpedantnsk", note: "Контакт указан в рабочей памятке", sort_order: 1 },
  { id: "seed-contact-2", label: "Основной телефон", value: "Добавить номер", url: null, note: "Укажите в админке", sort_order: 2 },
  { id: "seed-contact-3", label: "Адрес мастерской", value: "Добавить адрес", url: null, note: "Укажите в админке", sort_order: 3 },
];

export const seedData: WorkspaceData = {
  pricingRules: rules,
  priceItems: prices,
  helpArticles: help,
  contacts,
  settings: {
    brand: { title: "POT", subtitle: "Pedant our table", location: "Мастерская Pedant" },
    pricing: { complexity: 1.2, risk: 1.15, originalPart: 1.25, roundingStep: 100, finalAddition: 590, outsourcingMultiplier: 1.1, outsourcingSubtract: 10, outsourcingRoundingStep: 100, outsourcingAddition: 590 },
    buyback: { marketReserve: 0.05, marginReserve: 0.15, handlingFee: 1000, noRepairHandlingFee: 1000, saleCommission: 0.06, paymentFee: 0.01 },
    notice: "Внутренний инструмент мастерской. Перед расчётом проверьте актуальность прайса и наличие запчастей."
  }
};
