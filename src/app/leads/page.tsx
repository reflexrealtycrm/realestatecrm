import { Suspense } from "react";
import type { Metadata } from "next";
import { Topbar } from "@/components/Topbar";
import { LeadsView } from "./LeadsView";

export const metadata: Metadata = {
  title: "Leads Pipeline — Reflex Realty (PropDesk)",
};

export default function LeadsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Topbar title="Leads" breadcrumb="Pipelines /" />
      <Suspense
        fallback={
          <div className="m-6 h-96 animate-pulse rounded-lg border border-[#e5e7eb] bg-white" />
        }
      >
        <LeadsView />
      </Suspense>
    </div>
  );
}
