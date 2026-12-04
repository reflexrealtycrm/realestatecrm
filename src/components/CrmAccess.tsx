"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { canImportBrowserLeads, connectCrm, flushCrmSaves, updateCrmRecords, useCrmSaveError } from "./crm-storage";
import type { Lead } from "@/lib/data";

const LEGACY_LEADS_KEY = "propdesk_erino_leads_v1";

export function CrmAccess({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<"loading" | "signed-out" | "ready" | "unavailable">("loading");
  const [error, setError] = useState("");
  const [browserLeads, setBrowserLeads] = useState<Lead[]>([]);
  const saveError = useCrmSaveError();

  async function load() {
    try {
      if (!(await connectCrm())) {
        setStatus("signed-out");
        return;
      }
      setStatus("ready");
      try {
        const legacy = JSON.parse(localStorage.getItem(LEGACY_LEADS_KEY) ?? "[]");
        if (Array.isArray(legacy) && canImportBrowserLeads()) {
          setBrowserLeads(legacy);
        }
      } catch {
        // The browser may have no readable legacy data.
      }
    } catch {
      setStatus("unavailable");
    }
  }

  useEffect(() => {
    void Promise.resolve().then(load);
  }, []);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/sign-in/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      if (!response.ok) {
        setError("Sign-in failed. Check your staff email and password.");
        return;
      }
      await load();
    } catch {
      setError("Could not reach the sign-in service.");
    }
  }

  async function signOut() {
    try {
      const saved = await flushCrmSaves();
      if (!saved && !window.confirm("Some changes are unsaved. Sign out and discard them?")) return;
      const response = await fetch("/api/auth/sign-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (!response.ok) throw new Error();
      location.reload();
    } catch {
      setError("Could not sign out. Try again.");
    }
  }

  if (status === "ready") {
    return (
      <>
        <div className="flex flex-wrap items-center justify-end gap-3 border-b bg-white px-4 py-2 text-xs">
          {browserLeads.length > 0 && (
            <button className="text-violet-800 underline" type="button" onClick={() => {
              updateCrmRecords<Lead>("leads", (leads) => leads.length ? leads : browserLeads);
              setBrowserLeads([]);
            }}>
              Import {browserLeads.length} leads from this browser
            </button>
          )}
          <button className="text-zinc-700 underline" type="button" onClick={signOut}>Sign out</button>
        </div>
        {(saveError || error) && <p role="alert" className="bg-red-50 px-4 py-2 text-sm text-red-800">{saveError || error}</p>}
        {children}
      </>
    );
  }

  return (
    <main className="grid min-h-screen place-items-center p-6">
      <div className="w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-6">
        <h1 className="text-lg font-semibold">Reflex Realty CRM</h1>
        {status === "loading" && <p className="mt-3 text-sm">Loading CRM…</p>}
        {status === "unavailable" && (
          <div className="mt-3 text-sm">
            <p>Could not load the CRM database.</p>
            <button className="mt-2 text-violet-800 underline" type="button" onClick={load}>Try again</button>
          </div>
        )}
        {status === "signed-out" && (
          <form className="mt-4 grid gap-3" onSubmit={signIn}>
            <label className="grid gap-1 text-sm">
              Staff email
              <input className="rounded border border-zinc-300 p-2" name="email" type="email" autoComplete="username" required />
            </label>
            <label className="grid gap-1 text-sm">
              Password
              <input className="rounded border border-zinc-300 p-2" name="password" type="password" autoComplete="current-password" required />
            </label>
            {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
            <button className="rounded bg-violet-700 p-2 text-white">Sign in</button>
          </form>
        )}
      </div>
    </main>
  );
}
