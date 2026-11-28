import Link from "next/link";
import { Bell, CircleHelp, Search } from "lucide-react";
import { Logo } from "./Sidebar";

export function Topbar({ title }: { title: string }) {
  return (
    <header className="rounded-2xl border border-slate-200/70 bg-white px-5 py-3">
      {/* Small screens: logo + page links, since the sidebar is hidden */}
      <div className="mb-3 flex items-center justify-between lg:hidden">
        <Logo />
        <nav aria-label="Main menu" className="flex gap-4 text-sm font-medium text-slate-600">
          <Link href="/" className="hover:text-slate-900">Dashboard</Link>
          <Link href="/leads" className="hover:text-slate-900">Leads</Link>
        </nav>
      </div>

      <div className="flex items-center gap-4">
        <h1 className="hidden text-lg font-semibold text-slate-900 sm:block">{title}</h1>

        {/* Plain GET form: searching takes you to the leads page with ?q= */}
        <form action="/leads" role="search" className="relative flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            type="search"
            name="q"
            placeholder="Search leads, projects or clients..."
            aria-label="Search leads"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </form>

        <div className="ml-auto flex items-center gap-2">
          <IconButton label="Help (coming soon)"><CircleHelp className="size-[18px]" /></IconButton>
          <IconButton label="Notifications (coming soon)"><Bell className="size-[18px]" /></IconButton>
          <span
            className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-xs font-semibold text-white"
            aria-label="Admin profile"
          >
            AD
          </span>
        </div>
      </div>
    </header>
  );
}

function IconButton({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span
      title={label}
      aria-label={label}
      className="grid size-9 place-items-center rounded-full border border-slate-200 text-slate-500"
    >
      {children}
    </span>
  );
}
