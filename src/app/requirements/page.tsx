import type { Metadata } from "next";
import { Topbar } from "@/components/Topbar";
import { RequirementsView } from "@/components/requirements/RequirementsView";

export const metadata: Metadata = {
  title: "Requirements — Reflex Realty (PropDesk)",
};

export default function RequirementsPage() {
  return (
    <div className="flex flex-1 flex-col">
      <Topbar title="Requirements" breadcrumb="Pipelines /" />
      <RequirementsView />
    </div>
  );
}
