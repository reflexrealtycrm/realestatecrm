import { Suspense } from "react";
import type { Metadata } from "next";
import { Topbar } from "@/components/Topbar";
import { PropertiesView } from "@/components/properties/PropertiesView";

export const metadata: Metadata = {
  title: "Property Inventory — Reflex Realty (PropDesk)",
};

export default function PropertiesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Topbar title="Properties" breadcrumb="Inventory /" />
      <Suspense fallback={<div className="m-8 h-96 animate-pulse rounded-xl border border-slate-200 bg-white" />}>
        <PropertiesView />
      </Suspense>
    </div>
  );
}
