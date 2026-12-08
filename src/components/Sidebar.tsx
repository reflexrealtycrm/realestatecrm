"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  Building2,
  CalendarClock,
  CheckSquare,
  ChevronsLeft,
  ChevronsRight,
  FileSpreadsheet,
  GitBranch,
  House,
  Inbox,
  LayoutDashboard,
  PhoneCall,
  Plug,
  Contact,
  ClipboardList,
  StickyNote,
  type LucideIcon,
} from "lucide-react";
import { useLeadsStore } from "./LeadsProvider";

type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: number;
};

type NavSection = {
  title: string;
  items: NavItem[];
};

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#6d28d9] text-[14px] font-bold text-white shadow-xs">
        R
      </span>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <span className="block truncate text-[14px] font-semibold tracking-tight text-zinc-900">
            Reflex Realty
          </span>
          <span className="block truncate text-[10px] text-zinc-400">
            PropDesk
          </span>
        </div>
      )}
    </div>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const { openTasksCount, leads } = useLeadsStore();
  const upcomingVisits = leads.reduce(
    (sum, lead) => sum + (lead.siteVisits ?? []).filter((v) => v.status === "Scheduled").length,
    0,
  );

  const sections: NavSection[] = [
    {
      title: "Overview",
      items: [
        { label: "Dashboard", href: "/", icon: LayoutDashboard },
        { label: "Reports", href: "/reports", icon: BarChart3 },
        { label: "Activities", href: "/activities", icon: Activity },
        { label: "Notes", href: "/notes", icon: StickyNote },
        { label: "Tasks", href: "/tasks", icon: CheckSquare, badge: openTasksCount },
        { label: "Inbox", href: "/inbox", icon: Inbox },
        { label: "Calls", href: "/calls", icon: PhoneCall },
        { label: "Invoices", href: "/invoices", icon: FileSpreadsheet },
      ],
    },
    {
      title: "Pipelines",
      items: [
        { label: "Leads", href: "/leads", icon: GitBranch },
        { label: "Contacts", href: "/contacts", icon: Contact },
        { label: "Requirements", href: "/requirements", icon: ClipboardList },
        { label: "Site Visits", href: "/site-visits", icon: CalendarClock, badge: upcomingVisits },
      ],
    },
    {
      title: "Applications",
      items: [
        { label: "Properties", href: "/properties", icon: House },
        { label: "Projects", href: "/projects", icon: Building2 },
        { label: "Integrations", href: "/settings/integrations", icon: Plug },
      ],
    },
  ];

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <aside
      className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-[#e5e7eb] bg-[#f8f9fb] transition-all duration-200 lg:flex ${
        collapsed ? "w-[68px]" : "w-[220px]"
      }`}
    >
      <div className="flex h-13 items-center justify-between border-b border-[#e5e7eb] px-3.5">
        <Link href="/" className="min-w-0">
          <Logo compact={collapsed} />
        </Link>
      </div>

      <nav
        aria-label="Workspace navigation"
        className="erino-scroll flex-1 space-y-4 overflow-y-auto px-2 py-3"
      >
        {sections.map((section) => (
          <div key={section.title}>
            {!collapsed && (
              <p className="mb-1 px-2.5 text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                {section.title}
              </p>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      title={collapsed ? item.label : undefined}
                      aria-current={active ? "page" : undefined}
                      className={`group relative flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                        active
                          ? "bg-[#ede9fe]/80 text-[#5b21b6]"
                          : "text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-900"
                      } ${collapsed ? "justify-center px-0" : ""}`}
                    >
                      {active && (
                        <span
                          aria-hidden
                          className="absolute left-0 top-1 bottom-1 w-[3px] rounded-r-full bg-[#6d28d9]"
                        />
                      )}
                      <Icon
                        className={`size-4 shrink-0 ${
                          active ? "text-[#6d28d9]" : "text-zinc-500 group-hover:text-zinc-800"
                        }`}
                        strokeWidth={1.75}
                        aria-hidden
                      />
                      {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                      {!collapsed && item.badge !== undefined && item.badge > 0 && (
                        <span className="rounded-full bg-[#ef4444] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-[#e5e7eb] p-2">
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-[12px] font-medium text-zinc-600 transition-colors hover:bg-zinc-200/60 hover:text-zinc-900 ${
            collapsed ? "justify-center px-0" : ""
          }`}
        >
          {collapsed ? (
            <ChevronsRight className="size-4" aria-hidden />
          ) : (
            <>
              <ChevronsLeft className="size-4" aria-hidden />
              <span>Collapse Menu</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
