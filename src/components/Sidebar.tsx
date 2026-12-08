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
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#8b7cf6] to-[#6a5ae0] text-[15px] font-bold text-white shadow-[0_6px_14px_-4px_rgba(106,90,224,0.6)]">
        R
      </span>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <span className="block truncate text-[17px] font-bold tracking-tight text-[#1c1a33]">
            Reflex Realty
          </span>
          <span className="block truncate text-[11px] font-medium text-[#9a98ad]">
            PropDesk CRM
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
      className={`sticky top-5 hidden h-[calc(100vh-4.5rem)] shrink-0 flex-col rounded-[22px] bg-white shadow-[0_8px_30px_-12px_rgba(76,61,160,0.18)] transition-all duration-200 lg:flex ${
        collapsed ? "w-[76px]" : "w-[232px]"
      }`}
    >
      <div className={`flex items-center px-5 pb-4 pt-6 ${collapsed ? "justify-center px-0" : "justify-between"}`}>
        <Link href="/" className="min-w-0">
          <Logo compact={collapsed} />
        </Link>
      </div>

      <nav
        aria-label="Workspace navigation"
        className="erino-scroll flex-1 space-y-4 overflow-y-auto px-3 pb-3"
      >
        {sections.map((section) => (
          <div key={section.title}>
            {!collapsed && (
              <p className="mb-1.5 px-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#b3b1c4]">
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
                      className={`group relative flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] transition-colors ${
                        active
                          ? "bg-[#f2f0fd] font-semibold text-[#1c1a33]"
                          : "font-medium text-[#55536b] hover:bg-[#f7f6fd] hover:text-[#1c1a33]"
                      } ${collapsed ? "justify-center px-0" : ""}`}
                    >
                      {active && (
                        <span
                          aria-hidden
                          className="absolute -left-3 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#7c6cf2]"
                        />
                      )}
                      <Icon
                        className={`size-[18px] shrink-0 ${
                          active ? "text-[#7c6cf2]" : "text-[#8d8ba3] group-hover:text-[#55536b]"
                        }`}
                        strokeWidth={1.9}
                        aria-hidden
                      />
                      {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                      {!collapsed && item.badge !== undefined && item.badge > 0 && (
                        <span className="rounded-full bg-[#7c6cf2] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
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

      <div className="space-y-2 p-3">
        {!collapsed && (
          <div className="rounded-2xl bg-[#efedfc] px-4 py-4 text-center">
            <p className="text-[13px] font-bold text-[#1c1a33]">Help Center</p>
            <p className="mt-1 text-[11.5px] leading-snug text-[#77758c]">
              Have a problem?<br />Message your team.
            </p>
            <Link
              href="/inbox"
              className="mt-3 inline-flex h-9 w-full items-center justify-center rounded-xl bg-[#8b7cf6] text-[12.5px] font-semibold text-white shadow-[0_8px_16px_-8px_rgba(124,108,242,0.9)] transition-colors hover:bg-[#7c6cf2]"
            >
              Send a message
            </Link>
          </div>
        )}
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-label={collapsed ? "Expand menu" : "Collapse menu"}
          className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-[12px] font-medium text-[#8d8ba3] transition-colors hover:bg-[#f7f6fd] hover:text-[#1c1a33] ${
            collapsed ? "justify-center px-0" : ""
          }`}
        >
          {collapsed ? (
            <ChevronsRight className="size-4" aria-hidden />
          ) : (
            <>
              <ChevronsLeft className="size-4" aria-hidden />
              <span>Collapse menu</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
