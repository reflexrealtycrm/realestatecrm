"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { DeleteAlert } from "@/lib/recycle-bin";

const POLL_MS = 60_000;

/** Leads deleted by sales staff, for admins/subadmins. The server returns [] for everyone else. */
export function useDeleteAlerts() {
  const [alerts, setAlerts] = useState<DeleteAlert[]>([]);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/recycle-bin/alerts", { cache: "no-store" });
      if (!response.ok) return;
      setAlerts(((await response.json()) as { alerts: DeleteAlert[] }).alerts);
    } catch {
      // Offline or signed out: keep the last list; the next poll retries.
    }
  }, []);

  useEffect(() => {
    let active = true;
    const tick = () => { if (active && document.visibilityState === "visible") void load(); };
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, POLL_MS);
    return () => { active = false; clearTimeout(first); clearInterval(timer); };
  }, [load]);

  const dismiss = useCallback(async () => {
    const response = await fetch("/api/recycle-bin/alerts", { method: "PUT" }).catch(() => null);
    if (response?.ok) setAlerts([]);
  }, []);

  return { alerts, dismiss };
}

export function DeleteAlertsList({ alerts, onDismiss, onNavigate }: {
  alerts: DeleteAlert[];
  onDismiss: () => void;
  onNavigate: () => void;
}) {
  if (alerts.length === 0) return null;
  return (
    <div className="mb-3 border-b border-zinc-100 pb-3">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-xs font-semibold text-zinc-900">Leads deleted by sales ({alerts.length})</span>
        <button type="button" onClick={onDismiss} className="text-[11px] font-medium text-zinc-500 hover:text-zinc-900 hover:underline">
          Mark seen
        </button>
      </div>
      <ul className="max-h-40 space-y-1 overflow-y-auto">
        {alerts.map((alert) => (
          <li key={alert.id} className="rounded-md px-2 py-1 text-xs text-zinc-700">
            <span className="font-medium text-zinc-900">{alert.deletedBy}</span> deleted{" "}
            <span className="font-medium text-zinc-900">{alert.leadName || "a lead"}</span>
          </li>
        ))}
      </ul>
      <Link href="/settings/recycle-bin" onClick={onNavigate} className="mt-1 inline-block px-2 text-[11px] font-medium text-zinc-900 hover:underline">
        Open Recycle Bin
      </Link>
    </div>
  );
}
