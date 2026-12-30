import type { NextConfig } from "next";
const url = process.env.SUPABASE_URL?.trim() || "";
const key = process.env.SUPABASE_PUBLISHABLE_KEY?.trim() || "";
if (
  (url || key) &&
  (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url) ||
    !/^sb_publishable_[\w-]+$/.test(key))
)
  throw Error("Проверьте SUPABASE_URL и SUPABASE_PUBLISHABLE_KEY");
const config: NextConfig = {
  poweredByHeader: false,
  env: { NEXT_PUBLIC_POT_URL: url, NEXT_PUBLIC_POT_KEY: key },
  ...(process.env.POT_EXPORT === "1"
    ? { output: "export", trailingSlash: true }
    : {}),
};
export default config;
