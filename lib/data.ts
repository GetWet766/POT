import { createClient } from "./supabase/client";
import { seedData } from "./seed";
import type { WorkspaceData } from "./types";

export async function loadWorkspaceData(): Promise<{ data: WorkspaceData; usingFallback: boolean }> {
  const supabase = createClient();
  if (!supabase) return { data: seedData, usingFallback: true };

  const [rules, prices, help, contacts, settings] = await Promise.all([
    supabase.from("pricing_rules").select("*").order("sort_order"),
    supabase.from("price_items").select("*").order("sort_order"),
    supabase.from("help_articles").select("*").order("sort_order"),
    supabase.from("contacts").select("*").order("sort_order"),
    supabase.from("app_settings").select("key,value"),
  ]);

  const failed = [rules, prices, help, contacts, settings].some((result) => result.error);
  if (failed) return { data: seedData, usingFallback: true };

  const settingsMap: Record<string, any> = {};
  for (const row of settings.data ?? []) settingsMap[row.key] = row.value;
  return {
    data: {
      pricingRules: (rules.data?.length ? rules.data : seedData.pricingRules) as WorkspaceData["pricingRules"],
      priceItems: (prices.data?.length ? prices.data : seedData.priceItems) as WorkspaceData["priceItems"],
      helpArticles: (help.data?.length ? help.data : seedData.helpArticles) as WorkspaceData["helpArticles"],
      contacts: (contacts.data?.length ? contacts.data : seedData.contacts) as WorkspaceData["contacts"],
      settings: { ...seedData.settings, ...settingsMap },
    },
    usingFallback: false,
  };
}
