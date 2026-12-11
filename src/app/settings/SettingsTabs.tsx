"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLeadsStore } from "@/components/LeadsProvider";

const TABS = [
  { label: "Team & Account", href: "/settings/team", managerOnly: false },
  { label: "Integrations", href: "/settings/integrations", managerOnly: true },
  { label: "Recycle Bin", href: "/settings/recycle-bin", managerOnly: true },
];

/** Shown instead of a manager-only settings page when a salesperson opens its URL directly. */
export function ManagersOnly() {
  return (
    <p className="mx-4 mt-6 rounded-lg border border-slate-200 bg-white p-6 text-center text-[13px] text-slate-500 lg:mx-2">
      This section is only available to managers.{" "}
      <Link href="/settings/team" className="font-medium text-slate-900 underline">Go to Team &amp; Account</Link>
    </p>
  );
}

export function SettingsTabs() {
  const pathname = usePathname();
  const { isManager } = useLeadsStore();
  return (
    <nav aria-label="Settings sections" className="mx-4 flex gap-1 overflow-x-auto border-b border-slate-200 lg:mx-2">
      {TABS.filter((tab) => isManager || !tab.managerOnly).map((tab) => {
        const active = pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
              active
                ? "border-slate-950 text-slate-950"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
