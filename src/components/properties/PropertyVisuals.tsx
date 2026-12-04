import { Building2, House, LandPlot, Store, type LucideIcon } from "lucide-react";
import { STATUS_STYLES, type PropertyStatus, type PropertyType } from "@/lib/properties";

// Placeholder "photo" per property type until real image upload exists.
const TYPE_VISUALS: Record<PropertyType, { icon: LucideIcon; bg: string; fg: string }> = {
  Apartment: { icon: Building2, bg: "from-sky-100 via-blue-50 to-indigo-100", fg: "text-blue-600/70" },
  Villa: { icon: House, bg: "from-emerald-100 via-teal-50 to-cyan-100", fg: "text-emerald-600/70" },
  Plot: { icon: LandPlot, bg: "from-amber-100 via-orange-50 to-yellow-100", fg: "text-amber-600/70" },
  Commercial: { icon: Store, bg: "from-violet-100 via-slate-50 to-fuchsia-100", fg: "text-violet-600/70" },
};

export function PropertyThumb({
  type,
  className = "",
  iconClassName = "size-10",
}: {
  type: PropertyType;
  className?: string;
  iconClassName?: string;
}) {
  const { icon: Icon, bg, fg } = TYPE_VISUALS[type];
  return (
    <div className={`relative grid place-items-center overflow-hidden bg-gradient-to-br ${bg} ${className}`} aria-hidden>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.8),transparent_55%)]" />
      <Icon className={`relative ${fg} ${iconClassName}`} strokeWidth={1.25} />
    </div>
  );
}

export function StatusBadge({ status }: { status: PropertyStatus }) {
  const s = STATUS_STYLES[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${s.badge}`}>
      <span className={`size-1.5 rounded-full ${s.dot}`} aria-hidden />
      {status}
    </span>
  );
}
