import { Building2, Sprout, Store, type LucideIcon } from "lucide-react";
import type { PropertyCategory, PropertyStatus } from "@/lib/properties";

const STATUS_STYLES: Record<PropertyStatus, { dot: string; badge: string }> = {
  Active: { dot: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20" },
  Inactive: { dot: "bg-slate-400", badge: "bg-slate-100 text-slate-600 ring-slate-500/20" },
  Rented: { dot: "bg-violet-500", badge: "bg-violet-50 text-violet-700 ring-violet-600/20" },
  Sold: { dot: "bg-blue-500", badge: "bg-blue-50 text-blue-700 ring-blue-600/20" },
};

export function StatusBadge({ status }: { status: PropertyStatus }) {
  const s = STATUS_STYLES[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${s.badge}`}>
      <span className={`size-1.5 rounded-full ${s.dot}`} aria-hidden />
      {status}
    </span>
  );
}

const CATEGORY_ICONS: Record<PropertyCategory, { icon: LucideIcon; tone: string }> = {
  Residential: { icon: Building2, tone: "bg-blue-50 text-blue-600" },
  Commercial: { icon: Store, tone: "bg-violet-50 text-violet-600" },
  Agricultural: { icon: Sprout, tone: "bg-emerald-50 text-emerald-600" },
};

export function CategoryIcon({ category, className = "size-9" }: { category: PropertyCategory | null; className?: string }) {
  const { icon: Icon, tone } = category ? CATEGORY_ICONS[category] : { icon: Building2, tone: "bg-slate-100 text-slate-400" };
  return (
    <span className={`grid shrink-0 place-items-center rounded-lg ${tone} ${className}`} aria-hidden>
      <Icon className="size-[45%]" strokeWidth={1.75} />
    </span>
  );
}
