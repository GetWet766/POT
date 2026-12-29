export type PricingRule = {
  id: string;
  kind: "module" | "outsourcing";
  service_type: string;
  price_from: number;
  price_to: number;
  markup: number;
  markup_type: "fixed" | "coefficient";
  sort_order: number;
};

export type PriceItem = {
  id: string;
  category: string;
  title: string;
  subtitle: string | null;
  price: string | null;
  sort_order: number;
};

export type HelpArticle = {
  id: string;
  category: string;
  title: string;
  body: string;
  sort_order: number;
};

export type ContactItem = {
  id: string;
  label: string;
  value: string;
  url: string | null;
  note: string | null;
  sort_order: number;
};

export type SettingRow = { key: string; value: unknown };

export type WorkspaceData = {
  pricingRules: PricingRule[];
  priceItems: PriceItem[];
  helpArticles: HelpArticle[];
  contacts: ContactItem[];
  settings: Record<string, any>;
};
