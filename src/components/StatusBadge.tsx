import type { LeadStatus } from "@/lib/data";

const styles: Record<LeadStatus, string> = {
  New: "bg-blue-50 text-blue-600 ring-blue-200",
  Contacted: "bg-slate-50 text-slate-600 ring-slate-200",
  "Site Visit": "bg-amber-50 text-amber-600 ring-amber-200",
  Negotiation: "bg-violet-50 text-violet-600 ring-violet-200",
  Booked: "bg-emerald-50 text-emerald-600 ring-emerald-200",
  Lost: "bg-rose-50 text-rose-600 ring-rose-200",
};

export function StatusBadge({ status }: { status: LeadStatus }) {
  return (
    <span className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${styles[status]}`}>
      {status}
    </span>
  );
}
