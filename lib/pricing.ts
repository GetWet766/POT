import type { PricingRule } from "./types";

export function roundUp(value: number, step: number) {
  if (!Number.isFinite(value) || step <= 0) return 0;
  return Math.ceil(value / step) * step;
}

function findRule(rules: PricingRule[], kind: PricingRule["kind"], type: string, cost: number) {
  return rules
    .filter((rule) => rule.kind === kind && rule.service_type === type)
    .sort((a, b) => a.price_from - b.price_from)
    .find((rule) => cost >= rule.price_from && cost <= rule.price_to);
}

function basePrice(rule: PricingRule, cost: number) {
  return rule.markup_type === "fixed" ? cost + rule.markup : cost * rule.markup;
}

export function calculateModulePrice(rules: PricingRule[], type: string, cost: number, flags: { complexity: boolean; risk: boolean; original: boolean }, config: any) {
  const rule = findRule(rules, "module", type, cost);
  if (!rule) return { price: 0, error: "Для этой закупочной цены нет диапазона в справочнике." };
  let value = basePrice(rule, cost);
  if (flags.complexity) value *= Number(config.complexity ?? 1.2);
  if (flags.risk) value *= Number(config.risk ?? 1.15);
  if (flags.original) value *= Number(config.originalPart ?? 1.25);
  const rounded = roundUp(value, Number(config.roundingStep ?? 100)) + Number(config.finalAddition ?? 590);
  return { price: Math.ceil(rounded), error: null };
}

export function calculateOutsourcePrice(rules: PricingRule[], cost: number, config: any) {
  const rule = findRule(rules, "outsourcing", "Аутсорсинг", cost);
  if (!rule) return { price: 0, error: "Для этой суммы нет диапазона аутсорса." };
  const base = basePrice(rule, cost);
  const factor = Number(config.outsourcingMultiplier ?? 1.1);
  const subtract = Number(config.outsourcingSubtract ?? 10);
  const step = Number(config.outsourcingRoundingStep ?? 100);
  const addition = Number(config.outsourcingAddition ?? 590);
  return { price: roundUp(base * factor - subtract, step) + addition, error: null };
}

export const buybackChecks = [
  { key: "screen", title: "Экран", cap: 0.3, rows: ["Сколы, трещины, потёртости, царапины", "Проблемы с яркостью", "Пятна, волны", "Битые пиксели, полосы"], rates: [0.1,0.2,0.3,0.3] },
  { key: "battery", title: "Аккумулятор", cap: 0.2, rows: ["Износ 90–100%", "Износ 80–90%", "Износ 70–80%", "Меньше 70% или вздутие"], rates: [0.02,0.05,0.1,0.2] },
  { key: "cameras", title: "Камеры", cap: 0.1, rows: ["Пятна", "Не работает автофокус", "Дребезжание"], rates: [0.1,0.1,0.1] },
  { key: "sound", title: "Звук / микрофоны", cap: 0.1, rows: ["Тихий buzzer / speaker", "Не слышит собеседник", "Не пишет при записи", "Нет звука / записи"], rates: [0.02,0.05,0.1,0.1] },
  { key: "radio", title: "Радиомодули", cap: 0.1, rows: ["SIM / GSM", "Wi-Fi", "Bluetooth", "NFC"], rates: [0.1,0.1,0.1,0.1] },
  { key: "biometrics", title: "Face ID / Touch ID", cap: 0.3, rows: ["Работает нестабильно", "Функция недоступна", "Ошибка при настройке"], rates: [0.1,0.3,0.2] },
  { key: "body", title: "Корпус", cap: 0.3, rows: ["Сколы, потёртости, царапины", "Нарушена геометрия", "Трещины", "Отсутствуют элементы"], rates: [0.05,0.3,0.25,0.1] },
] as const;

export function calculateBuyback(input: { marketPrice: number; wear: number; repair: number; resale: number }, config: any) {
  const market = Math.max(0, input.marketPrice);
  const maxBuy = Math.max(0, market * (1 - input.wear - Number(config.marketReserve ?? 0.05) - Number(config.marginReserve ?? 0.15)));
  const fee = input.repair > 0 ? Number(config.handlingFee ?? 1000) : Number(config.noRepairHandlingFee ?? 1000) * 2;
  const profit = input.resale - maxBuy - input.repair - fee - ((input.resale - maxBuy) * Number(config.saleCommission ?? 0.06)) - (input.resale * Number(config.paymentFee ?? 0.01));
  return { maxBuy, profit };
}
