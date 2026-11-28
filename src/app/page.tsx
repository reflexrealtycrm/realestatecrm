import { BookingsChart } from "@/components/BookingsChart";
import { ExportButton } from "@/components/ExportButton";
import { LeadsTable } from "@/components/LeadsTable";
import { StatCard } from "@/components/StatCard";
import { TargetGauge } from "@/components/TargetGauge";
import { TodayDate } from "@/components/TodayDate";
import { Topbar } from "@/components/Topbar";
import { stats } from "@/lib/data";

export default function DashboardPage() {
  return (
    <>
      <Topbar title="Overview" />

      <div className="flex flex-wrap items-end justify-between gap-3 px-1">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Welcome back, Admin!</h2>
          <p className="mt-1 text-sm text-slate-500"><TodayDate /></p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700">This Month</span>
          <ExportButton />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} stat={stat} />
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <BookingsChart />
        </div>
        <TargetGauge />
      </div>

      <LeadsTable title="Recent Leads" limit={6} />
    </>
  );
}
