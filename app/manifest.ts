import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "POT — Pedant our table",
    short_name: "POT",
    description: "Рабочее пространство мастерской Pedant",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f5f0",
    theme_color: "#171b19",
    orientation: "any",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any maskable" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }
    ]
  };
}
