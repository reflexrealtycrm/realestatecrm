import { Suspense } from "react";
import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { CrmAccess } from "@/components/CrmAccess";
import { HelpBot } from "@/components/HelpBot";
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
      {/* Full-screen workspace: sidebar flush to the left edge, page on a soft lavender background. */}
      <div className={`min-h-screen bg-[#f4f3fb] ${workspaceFont.className}`}>
        <div className="flex min-h-screen gap-0 lg:gap-6">
          <Suspense
            fallback={
              <aside className="hidden w-[232px] shrink-0 bg-white lg:block" />
            }
          >
            <Sidebar />
          </Suspense>
          <main className="flex min-w-0 flex-1 flex-col lg:pr-4">{children}</main>
        </div>
        <HelpBot />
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
