import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { PwaRegister } from "@/components/pwa-register";

export const metadata: Metadata = {
  title: "POT — Pedant our table",
  description: "POT — рабочее приложение мастерской Pedant: калькуляторы, прайс, база знаний и контакты.",
  applicationName: "POT",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "POT" },
  formatDetection: { telephone: false },
  icons: { icon: ["/icon.svg", "/icon-192.png", "/icon-512.png"], apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#17365d",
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
