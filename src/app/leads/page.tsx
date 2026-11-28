import { Suspense } from "react";
import type { Metadata } from "next";
import { LeadsView } from "./LeadsView";
import { Topbar } from "@/components/Topbar";

export const metadata: Metadata = { title: "Leads — PropDesk" };

export default function LeadsPage() {
  return (
    <>
      <Topbar title="Leads" />
      {/* LeadsView reads ?q= from the URL, which is only known at request time */}
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>
        <LeadsView />
      </Suspense>
    </>
  );
}
