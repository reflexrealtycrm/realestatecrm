"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { Bell, LogOut, Search, Settings } from "lucide-react";
import { useSignOut } from "./CrmAccess";
import { getInitials } from "@/lib/format";
import { MobileNav } from "./MobileNav";
import { useLeadsStore } from "./LeadsProvider";
import { FollowUpReminders, useFollowUpNotifications } from "./FollowUpReminders";

export function Topbar({ title, breadcrumb }: { title?: string; breadcrumb?: string }) {
  const { dueFollowUps, overdueLeadsCount, currentUser } = useLeadsStore();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const signOut = useSignOut();
  useFollowUpNotifications(dueFollowUps);

  const dueCount = dueFollowUps.length;
  const shownFollowUps = dueFollowUps.slice(0, 6);

  return (
    <header className="sticky top-0 z-20 border-b border-[#e5e7eb] bg-white px-4 py-2.5 lg:px-6">
      <Suspense fallback={null}>
        <MobileNav className="mb-2.5 border-b border-zinc-100 pb-2.5 lg:hidden" />
      </Suspense>

      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {breadcrumb && (
            <span className="text-[12px] text-zinc-400">{breadcrumb}</span>
          )}
          {title && (
            <h1 className="truncate text-[14px] font-semibold text-zinc-900">
              {title}
            </h1>
          )}
        </div>

        <div className="ml-auto flex items-center gap-2.5">
          <form action="/leads" role="search" className="relative w-48 sm:w-72">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-zinc-400"
              aria-hidden
            />
            <input
              type="search"
              name="q"
              placeholder="Search leads, phone, projects..."
              aria-label="Global search"
              className="w-full rounded-md border border-[#e5e7eb] bg-[#f8f9fb] py-1.5 pl-8 pr-3 text-[12.5px] text-zinc-900 placeholder:text-zinc-400 focus:border-[#6d28d9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6d28d9]/15"
            />
          </form>

          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="Notifications"
              className="relative grid size-8 place-items-center rounded-md border border-[#e5e7eb] bg-white text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900"
            >
              <Bell className="size-4" strokeWidth={1.75} />
              {dueCount > 0 && (
                <span
                  className={`absolute -right-1 -top-1 grid min-w-[16px] place-items-center rounded-full px-1 text-[9px] font-bold leading-4 text-white ${
                    overdueLeadsCount > 0 ? "bg-[#ef4444]" : "bg-[#f59e0b]"
                  }`}
                >
                  {dueCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-lg border border-[#e5e7eb] bg-white p-3 shadow-lg">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-900">
                    Follow-ups due ({overdueLeadsCount} overdue · {dueCount - overdueLeadsCount} today)
                  </span>
                  <Link
                    href="/leads?filter=overdue"
                    onClick={() => setNotifOpen(false)}
                    className="text-[11px] font-medium text-[#6d28d9] hover:underline"
                  >
                    View all
                  </Link>
                </div>
                <ul className="space-y-1.5">
                  {shownFollowUps.map((lead) => (
                    <li key={lead.id}>
                      <Link
                        href={`/leads?leadId=${encodeURIComponent(lead.id)}`}
                        onClick={() => setNotifOpen(false)}
                        className="flex items-center justify-between rounded-md px-2 py-1.5 text-xs hover:bg-zinc-50"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-zinc-900">
                            {lead.name}
                          </p>
                          <p className="truncate text-[11px] text-zinc-500">
                            {lead.stage} · {lead.projectsInterestedIn}
                          </p>
                        </div>
                        <span
                          className={`ml-2 shrink-0 text-[10px] font-medium ${
                            lead.followUpState === "Overdue" ? "text-rose-600" : "text-amber-600"
                          }`}
                        >
                          {lead.followUpLabel}
                        </span>
                      </Link>
                    </li>
                  ))}
                  {shownFollowUps.length === 0 && (
                    <li className="py-3 text-center text-xs text-zinc-400">
                      All follow-ups are on track.
                    </li>
                  )}
                </ul>
                <FollowUpReminders />
              </div>
            )}
          </div>

          <Link
            href="/settings/integrations"
            title="Settings & Integrations"
            aria-label="Settings and Integrations"
            className="grid size-8 place-items-center rounded-md border border-[#e5e7eb] bg-white text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900"
          >
            <Settings className="size-4" strokeWidth={1.75} />
          </Link>

          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              aria-label="Profile menu"
              aria-expanded={profileOpen}
              title={currentUser}
              className="grid size-8 place-items-center rounded-full bg-[#6d28d9] text-[11px] font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6d28d9]"
            >
              {getInitials(currentUser)}
            </button>
            {profileOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setProfileOpen(false)} aria-hidden />
                <div className="absolute right-0 z-20 mt-2 w-52 rounded-lg border border-[#e5e7eb] bg-white p-1.5 shadow-lg">
                  <p className="truncate px-2.5 py-2 text-[12.5px] font-medium text-zinc-900">{currentUser}</p>
                  {signOut && (
                    <button
                      type="button"
                      onClick={() => { setProfileOpen(false); signOut(); }}
                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[12.5px] text-zinc-700 hover:bg-zinc-50 hover:text-red-600"
                    >
                      <LogOut className="size-4" strokeWidth={1.75} aria-hidden />
                      Sign out
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
