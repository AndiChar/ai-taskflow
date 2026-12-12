import type { Metadata } from "next";
import "./globals.css";
import "./taskflow.css";
export const metadata: Metadata = {
  title: "Нейрозадачник",
  description: "ИИ-платформа с нейро-задачником",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}