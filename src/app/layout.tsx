import { Suspense } from "react";
import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { CrmAccess } from "@/components/CrmAccess";
import { LeadsProvider } from "@/components/LeadsProvider";
import { Sidebar } from "@/components/Sidebar";
import "./globals.css";

// Rounded geometric face for the signed-in workspace (the login screen keeps its own look).
const workspaceFont = Plus_Jakarta_Sans({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Reflex Realty — PropDesk CRM",
  description:
    "AI-first real estate sales execution CRM with pipeline Kanban, drag-drop stage reasoning, lead notes, and enquiry management.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const workspace = (
    <LeadsProvider>
      {/* Lavender backdrop with one rounded "app window" holding the sidebar card and the page. */}
      <div className={`workspace-backdrop min-h-screen p-0 lg:p-5 ${workspaceFont.className}`}>
        <div className="flex min-h-screen gap-4 bg-[#f4f3fb]/90 lg:min-h-[calc(100vh-2.5rem)] lg:rounded-[30px] lg:p-4 lg:shadow-[0_30px_80px_-30px_rgba(76,61,160,0.35)] lg:ring-1 lg:ring-white/70 lg:backdrop-blur-xl">
          <Suspense
            fallback={
              <aside className="hidden w-[230px] shrink-0 rounded-[22px] bg-white lg:block" />
            }
          >
            <Sidebar />
          </Suspense>
          <main className="flex min-w-0 flex-1 flex-col">{children}</main>
        </div>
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
