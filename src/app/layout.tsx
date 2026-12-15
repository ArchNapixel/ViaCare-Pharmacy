import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ViaCare Pharmacy",
    template: "%s | ViaCare Pharmacy",
  },
  description:
    "Point of Sale, Inventory Management, and FEFO Expiry Tracking for ViaCare Pharmacy",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#f4f8fc] text-slate-900 font-sans">
        {children}
      </body>
    </html>
  );
}
