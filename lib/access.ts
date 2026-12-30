import type { Change } from "./records";
export const positions = ["Мастер", "Менеджер", "Админ", "Сотрудник"];
export function access(position: string) {
  const role = position.trim().toLowerCase();
  const admin = ["админ", "администратор"].includes(role);
  const manager = admin || role === "менеджер";
  const orders = manager || role === "мастер";
  return { admin, manager, orders };
}
export function canSave(position: string, change: Change) {
  const rights = access(position);
  switch (change.key) {
    case "O":
      return change.value === null ? rights.admin : rights.orders;
    case "S":
    case "C":
    case "H":
      return rights.manager;
    default:
      return rights.admin;
  }
}
