import type { NextConfig } from "next";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || "";
if (
  (url || key) &&
  (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url) ||
    !/^sb_publishable_[\w-]+$/.test(key))
)
  throw Error(
    "Проверьте NEXT_PUBLIC_SUPABASE_URL и NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  );
const config: NextConfig = {
  poweredByHeader: false,
  ...(process.env.POT_EXPORT === "1"
    ? { output: "export", trailingSlash: true }
    : {}),
};
export default config;
