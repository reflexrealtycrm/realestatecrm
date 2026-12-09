"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { Bell, LogOut, Search } from "lucide-react";
import { useSignOut } from "./CrmAccess";
import { getInitials } from "@/lib/format";
import { MobileNav } from "./MobileNav";
import { useLeadsStore } from "./LeadsProvider";
import { FollowUpReminders, useFollowUpNotifications } from "./FollowUpReminders";
import { DeleteAlertsList, useDeleteAlerts } from "./DeleteAlerts";

export function Topbar({ title, breadcrumb }: { title?: string; breadcrumb?: string }) {
  const { dueFollowUps, overdueLeadsCount, currentUser } = useLeadsStore();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const signOut = useSignOut();
  useFollowUpNotifications(dueFollowUps);
  const { alerts: deleteAlerts, dismiss: dismissDeleteAlerts } = useDeleteAlerts();

  const dueCount = dueFollowUps.length;
  const shownFollowUps = dueFollowUps.slice(0, 6);

  return (
    <header className="relative z-20 px-4 pb-3 pt-4 lg:px-2 lg:pt-3">
      <Suspense fallback={null}>
        <MobileNav className="mb-2.5 border-b border-zinc-100 pb-2.5 lg:hidden" />
      </Suspense>

      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          {breadcrumb && (
            <p className="text-[12px] font-medium text-[#9a98ad]">{breadcrumb}</p>
          )}
          {title && (
            <h1 className="truncate text-[22px] font-bold tracking-tight text-[#1c1a33] lg:text-[28px]">
              {title}
            </h1>
          )}
        </div>

        <div className="ml-auto flex items-center gap-3">
          <form action="/leads" role="search" className="relative w-44 sm:w-64">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8d8ba3]"
              aria-hidden
            />
            <input
              type="search"
              name="q"
              placeholder="Search something..."
              aria-label="Global search"
              className="h-10 w-full rounded-xl border border-transparent bg-white pl-10 pr-3 text-[13px] text-[#1c1a33] shadow-[0_4px_14px_-8px_rgba(76,61,160,0.25)] placeholder:text-[#a5a3b8] focus:border-[#c9c2fa] focus:outline-none focus:ring-3 focus:ring-[#7c6cf2]/15"
            />
          </form>

          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label={deleteAlerts.length ? `Notifications, ${deleteAlerts.length} deleted leads` : "Notifications"}
              className="relative grid size-10 place-items-center rounded-xl text-[#3a3852] transition-colors hover:bg-white"
            >
              <Bell className="size-[19px]" strokeWidth={1.9} />
              {dueCount === 0 && deleteAlerts.length > 0 && (
                <span className="absolute -right-1 -top-1 grid min-w-[16px] place-items-center rounded-full bg-slate-950 px-1 text-[9px] font-bold leading-4 text-white">
                  {deleteAlerts.length}
                </span>
              )}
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
              <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#ece9fb] bg-white p-3 shadow-[0_20px_50px_-20px_rgba(76,61,160,0.35)]">
                <DeleteAlertsList
                  alerts={deleteAlerts}
                  onDismiss={() => void dismissDeleteAlerts()}
                  onNavigate={() => setNotifOpen(false)}
                />
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-900">
                    Follow-ups due ({overdueLeadsCount} overdue · {dueCount - overdueLeadsCount} today)
                  </span>
                  <Link
                    href="/leads?filter=overdue"
                    onClick={() => setNotifOpen(false)}
                    className="text-[11px] font-medium text-[#7c6cf2] hover:underline"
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

          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              aria-label="Profile menu"
              aria-expanded={profileOpen}
              title={currentUser}
              className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-[#f3c9a8] to-[#d99a7b] text-[12px] font-bold text-white ring-2 ring-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7c6cf2]"
            >
              {getInitials(currentUser)}
            </button>
            {profileOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setProfileOpen(false)} aria-hidden />
                <div className="absolute right-0 z-20 mt-2 w-52 rounded-2xl border border-[#ece9fb] bg-white p-1.5 shadow-[0_20px_50px_-20px_rgba(76,61,160,0.35)]">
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
