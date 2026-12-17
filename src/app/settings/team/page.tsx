"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff, KeyRound, UserPlus, Users } from "lucide-react";
import { updateStaffTeam } from "@/components/crm-storage";
import { Topbar } from "@/components/Topbar";
import { SettingsTabs } from "../SettingsTabs";
import { ROLE_LABELS, TEAM_NAMES, isTeamName, type StaffRoleName, type TeamMember, type TeamName, type TeamResponse } from "@/lib/team";

const MIN_PASSWORD = 12;

async function readError(response: Response) {
  const body = (await response.json().catch(() => null)) as { error?: string; message?: string } | null;
  return body?.error ?? body?.message ?? `Something went wrong (error ${response.status}).`;
}

const input =
  "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-900 outline-none placeholder:text-slate-400 focus:border-slate-400 focus:ring-3 focus:ring-slate-900/5";
const label = "mb-1 block text-[12px] font-medium text-slate-600";
const primaryButton =
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-slate-950 px-4 text-[13px] font-medium text-white hover:bg-slate-800 disabled:opacity-40";

export default function TeamSettingsPage() {
  const [data, setData] = useState<TeamResponse | null>(null);
  const [loadError, setLoadError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/team", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(await readError(response));
        return (await response.json()) as TeamResponse;
      })
      .then((body) => { if (!cancelled) { setData(body); setLoadError(""); } })
      .catch((error: unknown) => { if (!cancelled) setLoadError(error instanceof Error ? error.message : "Could not load your team."); });
    return () => { cancelled = true; };
  }, [reload]);

  return (
    <div className="flex flex-1 flex-col">
      <Topbar title="Team & Account" breadcrumb="Settings /" />
      <SettingsTabs />
      <div className="mx-auto w-full max-w-[1100px] space-y-5 p-4 lg:p-6">
        {loadError && <p role="alert" className="rounded-lg border border-slate-300 bg-slate-50 p-3 text-[13px] font-medium text-slate-900">{loadError}</p>}
        {!data && !loadError && <div className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white" />}
        {data && (
          <>
            {data.canManage && (
              <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
                <TeamList data={data} onUpdated={() => setReload((n) => n + 1)} />
                <AddMemberForm roles={data.assignableRoles} onCreated={() => setReload((n) => n + 1)} />
              </div>
            )}
            <ChangePasswordForm me={data.me} />
          </>
        )}
      </div>
    </div>
  );
}

function Card({ icon, title, subtitle, children }: { icon: React.ReactNode; title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <header className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
        <span className="grid size-9 place-items-center rounded-full bg-slate-950 text-white">{icon}</span>
        <div>
          <h2 className="text-[14px] font-semibold text-slate-900">{title}</h2>
          <p className="text-[12px] text-slate-500">{subtitle}</p>
        </div>
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

function TeamList({ data, onUpdated }: { data: TeamResponse; onUpdated: () => void }) {
  const [savingMember, setSavingMember] = useState("");
  const [error, setError] = useState("");

  async function assignTeam(member: TeamMember, team: TeamName | "") {
    setSavingMember(member.id);
    setError("");
    try {
      const response = await fetch("/api/team", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: member.id, team }),
      });
      if (!response.ok) throw new Error(await readError(response));
      updateStaffTeam(member.name, team || null);
      onUpdated();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not update the team.");
    } finally {
      setSavingMember("");
    }
  }

  return (
    <Card icon={<Users className="size-4" />} title="Team members" subtitle={`${data.members.length} people can sign in`}>
      {error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead className="text-[11.5px] uppercase tracking-wide text-slate-400">
            <tr><th className="pb-2 font-medium">Name</th><th className="pb-2 font-medium">Email (login ID)</th><th className="pb-2 font-medium">Role</th><th className="pb-2 font-medium">Team</th><th className="pb-2 font-medium">Added</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.members.map((m) => (
              <tr key={m.id}>
                <td className="py-2.5 pr-3 font-medium text-slate-900">{m.name}</td>
                <td className="py-2.5 pr-3 text-slate-600">{m.email}</td>
                <td className="py-2.5 pr-3">
                  <span className={`rounded-full px-2 py-0.5 text-[11.5px] font-medium ${m.role === "admin" || m.role === "subadmin" ? "bg-slate-950 text-white" : "bg-slate-100 text-slate-700"}`}>
                    {ROLE_LABELS[m.role] ?? m.role}
                  </span>
                </td>
                <td className="py-2.5 pr-3 text-slate-600">
                  {data.assignableRoles.includes(m.role) ? (
                    <select aria-label={`Team for ${m.name}`} value={m.team ?? ""}
                      disabled={Boolean(savingMember)} className="rounded-md border border-slate-200 px-2 py-1"
                      onChange={(event) => {
                        const team = event.target.value;
                        if (team === "" || isTeamName(team)) void assignTeam(m, team);
                      }}>
                      <option value="">Unassigned</option>
                      {TEAM_NAMES.map((team) => <option key={team}>{team}</option>)}
                    </select>
                  ) : m.team ?? "Unassigned"}
                </td>
                <td className="py-2.5 text-slate-500">{new Date(m.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function PasswordInput({ id, value, onChange, autoComplete }: { id: string; value: string; onChange: (v: string) => void; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} className={`${input} pr-10`} required />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700">
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

function AddMemberForm({ roles, onCreated }: { roles: StaffRoleName[]; onCreated: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [team, setTeam] = useState<TeamName | "">("");
  const [role, setRole] = useState<StaffRoleName>("sales");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch("/api/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role, team }),
      });
      if (!response.ok) throw new Error(await readError(response));
      setMessage({ ok: true, text: `${name} can now sign in with ${email.trim().toLowerCase()}. Share the password with them privately.` });
      updateStaffTeam(name.trim(), team || null);
      setName(""); setEmail(""); setPassword(""); setRole("sales"); setTeam("");
      onCreated();
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error ? error.message : "Could not create the account." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card icon={<UserPlus className="size-4" />} title="Add team member" subtitle="Create a login for a new sales person">
      <form onSubmit={submit} className="space-y-3">
        <div><label htmlFor="new-name" className={label}>Full name</label><input id="new-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} className={input} required /></div>
        <div><label htmlFor="new-email" className={label}>Email (used as login ID)</label><input id="new-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" className={input} required /></div>
        <div>
          <label htmlFor="new-password" className={label}>Password (at least {MIN_PASSWORD} characters)</label>
          <PasswordInput id="new-password" value={password} onChange={setPassword} autoComplete="new-password" />
        </div>
        <div>
          <label htmlFor="new-role" className={label}>Role</label>
          <select id="new-role" value={role} onChange={(e) => setRole(e.target.value as StaffRoleName)} className={input}>
            {roles.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
          </select>
          <p className="mt-1 text-[11.5px] text-slate-500">Sales can see their own leads and assigned properties. Managers, sub-admins and admins can oversee all leads and properties.</p>
        </div>
        <div>
          <label htmlFor="new-team" className={label}>Team</label>
          <select id="new-team" value={team} className={input}
            onChange={(event) => setTeam(TEAM_NAMES.find((name) => name === event.target.value) ?? "")}>
            <option value="">Unassigned</option>
            {TEAM_NAMES.map((name) => <option key={name}>{name}</option>)}
          </select>
        </div>
        {message && <p role={message.ok ? "status" : "alert"} className={`rounded-lg border p-2 text-[12.5px] ${message.ok ? "border-slate-200 bg-slate-50 text-slate-700" : "border-slate-300 bg-slate-50 font-medium text-slate-900"}`}>{message.text}</p>}
        <button type="submit" disabled={saving || password.length < MIN_PASSWORD} className={`${primaryButton} w-full`}>{saving ? "Creating…" : "Create login"}</button>
      </form>
    </Card>
  );
}

function ChangePasswordForm({ me }: { me: TeamResponse["me"] }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next, revokeOtherSessions: true }),
      });
      if (!response.ok) throw new Error(response.status === 400 || response.status === 401 ? "Current password is wrong, or the new one is too short." : await readError(response));
      setMessage({ ok: true, text: "Password changed. You've been signed out on other devices." });
      setCurrent(""); setNext("");
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error ? error.message : "Could not change the password." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card icon={<KeyRound className="size-4" />} title="My account" subtitle={`${me.name} · ${me.email} · ${ROLE_LABELS[me.role] ?? me.role}`}>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div><label htmlFor="current-password" className={label}>Current password</label><PasswordInput id="current-password" value={current} onChange={setCurrent} autoComplete="current-password" /></div>
        <div><label htmlFor="next-password" className={label}>New password (at least {MIN_PASSWORD} characters)</label><PasswordInput id="next-password" value={next} onChange={setNext} autoComplete="new-password" /></div>
        <button type="submit" disabled={saving || !current || next.length < MIN_PASSWORD} className={primaryButton}>{saving ? "Saving…" : "Change password"}</button>
        {message && <p role={message.ok ? "status" : "alert"} className="text-[12.5px] text-slate-700 sm:col-span-3">{message.text}</p>}
      </form>
    </Card>
  );
}
