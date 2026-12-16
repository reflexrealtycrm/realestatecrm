"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { canImportBrowserLeads, connectCrm, flushCrmSaves, updateCrmRecords, useCrmSaveError } from "./crm-storage";
import type { Lead } from "@/lib/data";
import { RealtyBackdrop } from "./RealtyBackdrop";

const LEGACY_LEADS_KEY = "propdesk_erino_leads_v1";

// Lets the top bar's profile menu sign the user out.
const SignOutContext = createContext<(() => void) | null>(null);
export const useSignOut = () => useContext(SignOutContext);

export function CrmAccess({ children, databaseConfigured = true }: { children: ReactNode; databaseConfigured?: boolean }) {
  const [status, setStatus] = useState<"loading" | "signed-out" | "ready" | "unavailable">("loading");
  const signInPending = useRef(false);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState("");
  const [browserLeads, setBrowserLeads] = useState<Lead[]>([]);
  const saveError = useCrmSaveError();

  const load = useCallback(async () => {
    if (!databaseConfigured) {
      setStatus("signed-out");
      return;
    }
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
  }, [databaseConfigured]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (signInPending.current) return;
    if (!databaseConfigured) {
      setError("Staff sign-in requires a configured database. You can explore the demo below.");
      return;
    }
    setError("");
    const form = new FormData(event.currentTarget);
    signInPending.current = true;
    setSigningIn(true);
    try {
      const response = await fetch("/api/auth/sign-in/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: String(form.get("email") ?? "").trim(), password: form.get("password") }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) {
        setError(response.status === 429
          ? "Too many sign-in attempts. Try again in a minute."
          : response.status >= 500
            ? "Could not reach the sign-in service. Try again."
            : "Sign-in failed. Check your staff email and password.");
        signInPending.current = false;
        setSigningIn(false);
        return;
      }
      // Start the signed-in workspace with a fresh request carrying the new session cookie.
      window.location.reload();
    } catch {
      signInPending.current = false;
      setSigningIn(false);
      setError("Could not reach the sign-in service. Try again.");
    }
  }

  async function signOut() {
    if (!databaseConfigured) {
      setStatus("signed-out");
      setError("");
      return;
    }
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
        {browserLeads.length > 0 && (
          <div className="flex flex-wrap items-center justify-end gap-3 border-b bg-white px-4 py-2 text-xs">
            <button className="text-violet-800 underline" type="button" onClick={() => {
              updateCrmRecords<Lead>("leads", (leads) => leads.length ? leads : browserLeads);
              setBrowserLeads([]);
            }}>
              Import {browserLeads.length} leads from this browser
            </button>
          </div>
        )}
        {(saveError || error) && <p role="alert" className="bg-red-50 px-4 py-2 text-sm text-red-800">{saveError || error}</p>}
        <SignOutContext.Provider value={signOut}>{children}</SignOutContext.Provider>
      </>
    );
  }

  // While the saved session is being checked, show a neutral loader instead of the
  // sign-in screen, so signed-in staff don't see the login page flash on refresh.
  if (status === "loading") {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f6f7f9]" role="status" aria-live="polite">
        <div className="flex flex-col items-center gap-3">
          <span className="size-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-700" aria-hidden />
          <span className="text-[13px] text-zinc-500">Loading CRM…</span>
        </div>
      </div>
    );
  }

  return (
    <main className="realty-login">
      <section className="realty-story" aria-label="Reflex Realty">
        <div className="realty-brand"><span className="realty-brand-mark">R</span> REFLEX <span className="realty-brand-detail">REALTY</span></div>
        <div className="realty-story-copy">
          <p className="realty-eyebrow">YOUR NEXT CHAPTER STARTS HERE</p>
          <h1>Great relationships.<br /><span>Built from the ground up.</span></h1>
          <p>The space to connect people, properties, and possibilities.</p>
        </div>
        <RealtyBackdrop />
        <p className="realty-story-footer">REAL ESTATE. REAL CONNECTIONS.</p>
      </section>
      <section className="realty-login-panel" aria-labelledby="realty-login-title">
      <div className="realty-login-card">
        <div className="realty-card-icon" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z" /><path d="M9 21v-8h6v8" /></svg></div>
        <p className="realty-eyebrow">REFLEX REALTY CRM</p>
        <h2 id="realty-login-title">Welcome back</h2>
        <p className="realty-login-intro">Your properties. Your people. All in one place.</p>
        {status === "unavailable" && (
          <div className="mt-3 text-sm">
            <p>Could not load the CRM database.</p>
            <button className="mt-2 text-violet-800 underline" type="button" onClick={load}>Try again</button>
          </div>
        )}
        {status === "signed-out" && (
          <form className="realty-login-form" onSubmit={signIn} aria-busy={signingIn}>
            <label className="grid gap-1 text-sm">
              Staff email
              <input className="realty-input" name="email" type="email" placeholder="you@company.com" autoComplete="username" required />
            </label>
            <label className="grid gap-1 text-sm">
              Password
              <input className="realty-input" name="password" type="password" placeholder="Enter your password" autoComplete="current-password" required />
            </label>
            {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
            <button className="realty-submit disabled:opacity-60" type="submit" disabled={signingIn}>{signingIn ? "Signing in…" : "Sign in"}</button>
          </form>
        )}
        {!databaseConfigured && status === "signed-out" && (
          <div className="mt-5 grid gap-2 text-center">
            <p className="text-sm text-slate-500">Local preview · Staff sign-in is not configured.</p>
            <button type="button" className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-600" onClick={() => { setError(""); setStatus("ready"); }}>Explore demo workspace</button>
          </div>
        )}
        <p className="realty-access-note">Authorized staff access</p>
      </div>
      <p className="realty-panel-footer">Reflex Realty &middot; A better way to build your business.</p>
      </section>
    </main>
  );
}
