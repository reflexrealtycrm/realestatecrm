import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Sidebar } from "@/components/Sidebar";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PropDesk — Real Estate CRM",
  description: "Leads, site visits and bookings for real estate sales teams.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#eef2f8] text-slate-900">
        <div className="mx-auto flex max-w-[1600px] gap-4 p-4">
          <Sidebar />
          <main className="min-w-0 flex-1 space-y-4">{children}</main>
        </div>
      </body>
    </html>
  );
}
