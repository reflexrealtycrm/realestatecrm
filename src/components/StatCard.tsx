import { ArrowUp, CalendarCheck, Handshake, Info, IndianRupee, Users } from "lucide-react";
import type { Stat } from "@/lib/data";

const icons = {
  leads: Users,
  visits: CalendarCheck,
  value: IndianRupee,
  bookings: Handshake,
};

export function StatCard({ stat }: { stat: Stat }) {
  const Icon = icons[stat.icon];
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white p-5">
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 place-items-center rounded-full bg-blue-50 text-blue-600">
          <Icon className="size-4" aria-hidden />
        </span>
        <p className="flex-1 text-sm font-medium text-slate-700">{stat.label}</p>
        <Info className="size-4 text-slate-300" aria-hidden />
      </div>
      <p className="mt-4 text-3xl font-semibold tracking-tight text-slate-900">{stat.value}</p>
      <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
        <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-600">
          <ArrowUp className="size-3" aria-hidden />
          {stat.change}%
        </span>
        From the last month
      </p>
    </div>
  );
}
