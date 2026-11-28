"use client";

import { useSearchParams } from "next/navigation";
import { LeadsTable } from "@/components/LeadsTable";

export function LeadsView() {
  const q = useSearchParams().get("q") ?? "";
  // key resets the table's search box when a new top-bar search arrives
  return <LeadsTable key={q} title="All Leads" initialQuery={q} />;
}
