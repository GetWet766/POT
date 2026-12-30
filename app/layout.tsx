import "./globals.css";
import { Account } from "@/components/account";
export const metadata = {
  title: "POT · Pedant our table",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/192.png", apple: "/192.png" },
  robots: { index: false, follow: false },
};
export const viewport = { themeColor: "#f3f6fb" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <Account>{children}</Account>
      </body>
    </html>
  );
}
