"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  CalendarCheck,
  ChartColumn,
  ChevronDown,
  LayoutGrid,
  Mail,
  Plus,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";

type NavItem = { label: string; icon: LucideIcon; href?: string };

// Items without an href are planned for later phases.
const mainMenu: NavItem[] = [
  { label: "Dashboard", icon: LayoutGrid, href: "/" },
  { label: "Leads", icon: Users, href: "/leads" },
  { label: "Site Visits", icon: CalendarCheck },
  { label: "Messages", icon: Mail },
  { label: "Properties", icon: Building2 },
  { label: "Reports", icon: ChartColumn },
];

const tools = [
  { label: "99acres", initials: "99", color: "bg-sky-600" },
  { label: "MagicBricks", initials: "MB", color: "bg-rose-500" },
  { label: "Housing.com", initials: "H", color: "bg-violet-600" },
];

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-sm">
        <Building2 className="size-5" aria-hidden />
      </span>
      <span className="text-xl font-semibold tracking-tight text-slate-900">PropDesk</span>
    </div>
  );
}

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-4 hidden h-[calc(100vh-2rem)] w-64 shrink-0 flex-col rounded-2xl border border-slate-200/70 bg-white p-5 lg:flex">
      <Logo />

      <nav aria-label="Main menu" className="mt-8">
        <SectionTitle>Main Menu</SectionTitle>
        <ul className="mt-2 space-y-1">
          {mainMenu.map((item) => {
            const active = item.href === pathname;
            const Icon = item.icon;
            const content = (
              <>
                <Icon className="size-[18px]" aria-hidden />
                <span className="flex-1">{item.label}</span>
                {!item.href && <SoonTag />}
              </>
            );
            return (
              <li key={item.label} className="relative">
                {active && (
                  <span className="absolute -left-5 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r bg-blue-600" />
                )}
                {item.href ? (
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                      active
                        ? "bg-slate-100 font-medium text-slate-900"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    {content}
                  </Link>
                ) : (
                  <span className="flex cursor-default items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-400">
                    {content}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="my-5 border-t border-slate-100" />

      <div>
        <SectionTitle>Tools</SectionTitle>
        <ul className="mt-2 space-y-1">
          {tools.map((tool) => (
            <li key={tool.label} className="flex items-center gap-3 px-3 py-2 text-sm text-slate-600">
              <span className={`grid size-5 place-items-center rounded-md text-[9px] font-bold text-white ${tool.color}`}>
                {tool.initials}
              </span>
              <span className="flex-1">{tool.label}</span>
              <SoonTag />
            </li>
          ))}
          <li className="flex items-center gap-3 px-3 py-2 text-sm text-slate-400">
            <Plus className="size-[18px]" aria-hidden />
            <span className="flex-1">Add New Tool</span>
            <SoonTag />
          </li>
        </ul>
      </div>

      <div className="mt-auto rounded-xl border border-slate-100 bg-slate-50 p-4">
        <p className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
          <Sparkles className="size-4 text-blue-600" aria-hidden />
          Boost with AI
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
          AI lead scoring, follow-up suggestions and call summaries.
        </p>
        <button
          type="button"
          disabled
          className="mt-3 w-full cursor-not-allowed rounded-lg bg-blue-600/60 py-2 text-xs font-medium text-white"
        >
          Coming soon
        </button>
      </div>
    </aside>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center justify-between px-1 text-xs text-slate-500">
      {children}
      <ChevronDown className="size-3.5" aria-hidden />
    </p>
  );
}

function SoonTag() {
  return (
    <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">Soon</span>
  );
}
