import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { PwaRegister } from "@/components/pwa-register";

export const metadata: Metadata = {
  title: "POT — Pedant our table",
  description: "Рабочее пространство мастерской Pedant: калькуляторы, прайс, база знаний и контакты.",
  applicationName: "POT",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "POT" },
  formatDetection: { telephone: false },
  icons: { icon: ["/icon.svg", "/icon-192.png", "/icon-512.png"], apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#171b19",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="ru">
      <body>
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
