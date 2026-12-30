export const devices: Record<string, string[]> = {
  Геймпад: [
    "DualShock 4",
    "DualSense",
    "DualSense Edge",
    "Xbox Wireless Controller",
    "Xbox Elite Series 2",
    "Nintendo Switch Pro Controller",
  ],
  Мышь: [
    "Logitech G403",
    "Logitech G Pro X Superlight",
    "Logitech G102",
    "Logitech G305",
    "Razer DeathAdder V3",
    "Razer Viper V2 Pro",
  ],
  Клавиатура: ["HyperX Alloy Origins", "Logitech G Pro", "Razer BlackWidow V3"],
  Наушники: [
    "HyperX Cloud III",
    "HyperX Cloud II",
    "AirPods Pro",
    "Logitech G Pro X",
  ],
  Консоль: [
    "PlayStation 5",
    "PlayStation 4",
    "Xbox Series X",
    "Xbox Series S",
    "Nintendo Switch",
  ],
  Телефон: [],
  Планшет: ["iPad Air", "iPad Pro", "Samsung Galaxy Tab S9"],
  Ноутбук: ["MacBook Pro", "MacBook Air", "Lenovo Legion 5", "ASUS TUF Gaming"],
  ПК: ["Mac mini", "iMac"],
  Прочее: [],
};
export const services = [
  "Диагностика",
  "Замена стиков (1 шт)",
  "Замена стиков (2 шт)",
  "Замена датчика Холла (1 шт)",
  "Замена датчиков Холла (2 шт)",
  "Замена кабеля",
  "Замена колеса прокрутки",
  "Замена энкодера",
  "Замена переключателя",
  "Замена микрофона",
  "Замена разъёма USB-C",
  "Замена дисплея",
  "Замена аккумулятора",
  "Переклей стекла",
  "Замена шлейфа",
  "Замена матрицы",
  "Чистка и замена термопасты",
  "Замена разъёма HDMI",
  "Пайка",
  "Чистка",
];
export const colors = [
  "Чёрный",
  "Белый",
  "Серый",
  "Серебристый",
  "Графитовый",
  "Синий",
  "Зелёный",
  "Красный",
  "Розовый",
  "Золотистый",
];
export function cleanJob(t: string) {
  const v = t.trim();
  if (/^(1|один)\s*стик[аи]?$/i.test(v) || /^(левый|правый) стик$/i.test(v))
    return services[1];
  if (/^2\s*стик[аи]?$/i.test(v)) return services[2];
  return v;
}
export function dateISO(d: Date) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
