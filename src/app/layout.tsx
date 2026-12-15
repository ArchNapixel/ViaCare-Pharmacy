import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ViaCare Pharmacy",
  description: "POS, Inventory, and Expiry Tracking System for ViaCare Pharmacy",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
