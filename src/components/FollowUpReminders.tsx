"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Lead } from "@/lib/data";

const ENABLED_KEY = "propdesk_followup_alerts_v1";
const NOTIFIED_KEY = "propdesk_followup_notified_v1";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function readEnabled() {
  try {
    return localStorage.getItem(ENABLED_KEY) === "on" &&
      typeof Notification !== "undefined" && Notification.permission === "granted";
  } catch {
    return false;
  }
}

function setEnabled(on: boolean) {
  try {
    localStorage.setItem(ENABLED_KEY, on ? "on" : "off");
  } catch {
    // Storage blocked: the toggle simply won't persist.
  }
  for (const listener of listeners) listener();
}

function useAlertsEnabled() {
  return useSyncExternalStore(subscribe, readEnabled, () => false);
}

/**
 * Shows one browser notification per due follow-up per day, while the CRM is open
 * in a tab. Nothing runs when the tab is closed: that needs a server push or email.
 */
export function useFollowUpNotifications(dueFollowUps: Lead[]) {
  const enabled = useAlertsEnabled();

  useEffect(() => {
    if (!enabled || dueFollowUps.length === 0) return;
    const today = new Date().toDateString();
    let notified: { day: string; ids: string[] } = { day: today, ids: [] };
    try {
      const saved = JSON.parse(localStorage.getItem(NOTIFIED_KEY) ?? "null");
      if (saved?.day === today && Array.isArray(saved.ids)) notified = saved;
    } catch {
      // Malformed value: start fresh for today.
    }
    const fresh = dueFollowUps.filter((lead) => !notified.ids.includes(lead.id));
    if (fresh.length === 0) return;

    const body = fresh.length === 1
      ? `${fresh[0].name} — ${fresh[0].followUpLabel}`
      : `${fresh.length} leads need a follow-up, starting with ${fresh[0].name}.`;
    const notification = new Notification("Follow-ups due", { body, tag: "propdesk-followups" });
    notification.onclick = () => {
      window.focus();
      window.location.href = fresh.length === 1
        ? `/leads?leadId=${encodeURIComponent(fresh[0].id)}`
        : "/leads?filter=overdue";
    };
    try {
      localStorage.setItem(NOTIFIED_KEY, JSON.stringify({ day: today, ids: [...notified.ids, ...fresh.map((l) => l.id)] }));
    } catch {
      // Without storage the same reminder may repeat on reload; acceptable.
    }
  }, [enabled, dueFollowUps]);
}

/** Toggle shown inside the bell menu. */
export function FollowUpReminders() {
  const enabled = useAlertsEnabled();
  const supported = typeof Notification !== "undefined";
  const blocked = supported && Notification.permission === "denied";

  async function toggle() {
    if (enabled) {
      setEnabled(false);
      return;
    }
    const permission = await Notification.requestPermission();
    setEnabled(permission === "granted");
  }

  if (!supported) return null;
  return (
    <div className="mt-2 border-t border-zinc-100 pt-2 text-[11px] text-zinc-500">
      {blocked ? (
        <p>Pop-up reminders are blocked. Allow notifications for this site in your browser settings.</p>
      ) : (
        <label className="flex cursor-pointer items-center justify-between gap-2">
          <span>Pop-up reminders while the CRM is open</span>
          <input type="checkbox" checked={enabled} onChange={() => void toggle()} className="accent-[#6d28d9]" />
        </label>
      )}
    </div>
  );
}
