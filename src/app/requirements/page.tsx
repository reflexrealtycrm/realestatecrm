import type { Metadata } from "next";
import { Topbar } from "@/components/Topbar";
import { RequirementsView } from "@/components/requirements/RequirementsView";

export const metadata: Metadata = {
  title: "Requirements — Reflex Realty (PropDesk)",
};

export default function RequirementsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Topbar title="Requirements" breadcrumb="Pipelines /" />
      <RequirementsView />
    </div>
  );
}
