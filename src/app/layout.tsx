import { Suspense } from "react";
import type { Metadata } from "next";
import { CrmAccess } from "@/components/CrmAccess";
import { LeadsProvider } from "@/components/LeadsProvider";
import { Sidebar } from "@/components/Sidebar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Reflex Realty — PropDesk CRM",
  description:
    "AI-first real estate sales execution CRM with pipeline Kanban, drag-drop stage reasoning, lead notes, and enquiry management.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const workspace = (
    <LeadsProvider>
      <div className="flex min-h-screen">
        <Suspense
          fallback={
            <aside className="hidden w-[224px] shrink-0 border-r border-[#e5e7eb] bg-[#f8f9fb] lg:block" />
          }
        >
          <Sidebar />
        </Suspense>
        <main className="flex min-w-0 flex-1 flex-col">{children}</main>
      </div>
    </LeadsProvider>
  );
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#f6f7f9] font-sans text-zinc-900">
        <CrmAccess databaseConfigured={Boolean(process.env.DATABASE_URL)}>{workspace}</CrmAccess>
      </body>
    </html>
  );
}
