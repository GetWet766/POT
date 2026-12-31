import type { Workbook } from "./model";
import { numeric } from "./calculation";
export type RecordRef = { id: string; rev: number };
export type Task = {
  seq: number;
  service: string;
  master_id: string | null;
  master_name: string;
};
export type Rows = {
  pot_branches: { name: string; address: string; priority?: number };
  pot_mos_prices: {
    brand: string;
    model: string;
    service: string;
    cost: number | null;
    is_minimum: boolean;
    notes: string;
  };
  pot_prices: {
    category: string;
    service: string;
    amount: number | null;
    price_rule: string | null;
    notes: string;
  };
  pot_contacts: {
    name: string;
    purpose: string;
    address: string;
    contact: string;
    categories: string[];
  };
  pot_articles: { title: string; content: string };
  pot_order_groups: { name: string; branch_id: string | null };
  pot_orders: {
    group_id: string;
    received_on: string | null;
    device: string;
    category: string;
    color: string;
    asset_tag: string;
    pot_order_tasks: Task[];
    notes: string;
    status: string;
  };
  pot_shifts: {
    month_label: string;
    branch: string;
    employee: string;
    day_no: number;
    state: number;
  };
  pot_calculations: {
    name: string;
    parameters: Workbook["F"] | Workbook["B"] | Workbook["T"][string];
  };
};
export type Table = keyof Rows;
export type Records = { [T in Table]: (Rows[T] & RecordRef)[] };
export type Change =
  | { key: "P" | "L" | "C" | "H"; index: number; value: string[] | null }
  | { key: "O"; group: string; index: number; value: string[] | null }
  | {
      key: "S";
      month: string;
      branch: string;
      employee: string;
      day: number;
      state: number;
    }
  | {
      key: "formula";
      name: string;
      value: Rows["pot_calculations"]["parameters"];
    };
export function tablesFor(route: string): Table[] {
  switch (route) {
    case "/orders":
      return [
        "pot_branches",
        "pot_order_groups",
        "pot_orders",
        "pot_mos_prices",
        "pot_prices",
      ];
    case "/prices":
      return ["pot_mos_prices", "pot_prices", "pot_calculations"];
    case "/schedule":
      return ["pot_shifts", "pot_branches"];
    case "/help":
      return ["pot_articles"];
    case "/contacts":
      return ["pot_contacts"];
    case "/":
      return ["pot_calculations"];
    case "/settings":
      return ["pot_branches", "pot_order_groups", "pot_calculations"];
    default:
      return ["pot_calculations"];
  }
}
export function emptyRecords(): Records {
  return {
    pot_branches: [],
    pot_mos_prices: [],
    pot_prices: [],
    pot_contacts: [],
    pot_articles: [],
    pot_order_groups: [],
    pot_orders: [],
    pot_shifts: [],
    pot_calculations: [],
  };
}
// Keep the display format independent of database types and keys.
export function toView(rows: Records): Workbook {
  const O = {};
  const S: Workbook["S"] = Object.create(null);
  for (const s of rows.pot_shifts) {
    const roster = (S[s.month_label] ??= []);
    let line = roster.find(([b, e]) => b === s.branch && e === s.employee);
    if (!line) {
      line = [s.branch, s.employee, []];
      roster.push(line);
    }
    line[2][s.day_no - 1] = s.state;
  }
  const { fees, wear, laptopFees, ...tariffs } = Object.fromEntries(
    rows.pot_calculations.map((r) => [r.name, r.parameters]),
  );
  return {
    O,
    S,
    F: fees as Workbook["F"],
    laptopFees: laptopFees as number[],
    B: wear as Workbook["B"],
    T: tariffs as Workbook["T"],
    P: rows.pot_mos_prices.map((p) => [
      "Переклей",
      p.brand,
      p.model,
      p.service,
      p.cost === null ? "Уточняйте" : (p.is_minimum ? "От " : "") + p.cost,
      p.notes,
    ]),
    L: rows.pot_prices.map((p) => [
      p.category,
      p.service,
      p.amount === null ? p.price_rule || "" : String(p.amount),
      p.notes,
    ]),
    C: rows.pot_contacts.map((c) => [
      c.name,
      c.purpose,
      c.address,
      c.contact,
      ...c.categories,
    ]),
    H: rows.pot_articles.map((a) => [a.title, a.content]),
  };
}
export type Mutation = {
  table: Table;
  target?: RecordRef;
  values: Partial<Rows[Table]> | null;
};
export function mutation(rows: Records, c: Change): Mutation {
  function existing<T extends Table>(
    table: T,
    target: RecordRef | undefined,
    values: Partial<Rows[T]>,
  ): Mutation {
    if (!target) throw Error("Запись не найдена");
    return { table, target, values };
  }
  if (c.key === "formula")
    return existing(
      "pot_calculations",
      rows.pot_calculations.find((x) => x.name === c.name),
      { parameters: c.value },
    );
  if (c.key === "S")
    return existing(
      "pot_shifts",
      rows.pot_shifts.find(
        (x) =>
          x.month_label === c.month &&
          x.branch === c.branch &&
          x.employee === c.employee &&
          x.day_no === c.day,
      ),
      { state: c.state },
    );
  const { index, value: v } = c;
  function row<T extends Table>(
    table: T,
    values: Rows[T] | null,
    source: RecordRef[] = rows[table],
  ): Mutation {
    const target = source[index];
    if (!target && (index !== -1 || !values)) throw Error("Запись не найдена");
    return { table, target, values };
  }
  switch (c.key) {
    case "P":
      return row(
        "pot_mos_prices",
        v && {
          brand: v[1],
          model: v[2],
          service: v[3],
          cost: v[4] === "Уточняйте" ? null : numeric(v[4]),
          is_minimum: /^от/i.test(v[4]),
          notes: v[5],
        },
      );
    case "L": {
      const isAmount = v && /^-?\d+$/.test(v[2]);
      return row(
        "pot_prices",
        v && {
          category: v[0],
          service: v[1],
          amount: isAmount ? +v[2] : null,
          price_rule: isAmount ? null : v[2],
          notes: v[3],
        },
      );
    }
    case "C":
      return row(
        "pot_contacts",
        v && {
          name: v[0],
          purpose: v[1],
          address: v[2],
          contact: v[3],
          categories: v.slice(4),
        },
      );
    case "H":
      return row("pot_articles", v && { title: v[0], content: v[1] });
    case "O":
      throw Error("Используйте транзакцию pot_save_order");
  }
}
