"use client";

import { useSearchParams } from "next/navigation";
import { LeadsTable } from "@/components/LeadsTable";
import { LEAD_STATUSES, type LeadStatus } from "@/lib/data";

function isLeadStatus(value: string | null): value is LeadStatus {
  return LEAD_STATUSES.includes(value as LeadStatus);
}

export function LeadsView() {
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const rawStatus = params.get("status");
  const status = isLeadStatus(rawStatus) ? rawStatus : "all";
  // key resets the table's filters when new URL filters arrive
  return <LeadsTable key={`${q}|${status}`} title="All Leads" initialQuery={q} initialStatus={status} />;
}
