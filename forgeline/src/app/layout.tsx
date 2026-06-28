import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ForgeLine",
  description: "Aerospace ERP/MES — work orders, travelers, and quality.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
