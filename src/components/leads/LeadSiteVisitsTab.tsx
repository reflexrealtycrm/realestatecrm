"use client";

import { useState } from "react";
import { CalendarClock, CheckCircle2, MessageCircle, UserX, XCircle } from "lucide-react";
import { PROJECTS, type Lead, type SiteVisit } from "@/lib/data";
import { useLeadsStore, type SiteVisitOutcome } from "../LeadsProvider";

const inputCls =
  "w-full rounded-md border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[12px] text-zinc-900 focus:border-[#6d28d9] focus:outline-none focus:ring-2 focus:ring-[#6d28d9]/15";

const STATUS_STYLE: Record<SiteVisit["status"], string> = {
  Scheduled: "bg-sky-50 text-sky-700",
  Completed: "bg-emerald-50 text-emerald-700",
  "No-show": "bg-amber-50 text-amber-700",
  Cancelled: "bg-zinc-100 text-zinc-600",
};

function localToday() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

/** wa.me link with a ready-to-send visit reminder; the salesperson sends it from their own WhatsApp. */
export function whatsAppReminderUrl(lead: Lead, visit: SiteVisit) {
  const digits = lead.phone.replace(/\D/g, "");
  const phone = digits.length === 10 ? `91${digits}` : digits;
  const text =
    `Hi ${lead.name}, this is a reminder of your site visit to ${visit.project} on ` +
    `${visit.date} at ${visit.time}. ${visit.assignee} will meet you there. — Reflex Realty`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function LeadSiteVisitsTab({ lead }: { lead: Lead }) {
  const { scheduleSiteVisit, recordSiteVisitOutcome, owners, isManager, currentUser } = useLeadsStore();
  const visits = lead.siteVisits ?? [];
  const pending = visits.find((v) => v.status === "Scheduled");

  const [date, setDate] = useState(localToday());
  const [time, setTime] = useState("11:00");
  const [project, setProject] = useState(
    (PROJECTS as readonly string[]).includes(lead.projectsInterestedIn) ? lead.projectsInterestedIn : PROJECTS[0],
  );
  const [assignee, setAssignee] = useState(isManager ? lead.owner : currentUser);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  const [outcomeFor, setOutcomeFor] = useState<{ id: string; outcome: SiteVisitOutcome } | null>(null);
  const [feedback, setFeedback] = useState("");

  function handleSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (!date || !time) {
      setError("Pick a date and time for the visit.");
      return;
    }
    if (date < localToday()) {
      setError("The visit date can't be in the past.");
      return;
    }
    scheduleSiteVisit({ leadId: lead.id, date, time, project, assignee, notes });
    setNotes("");
    setError("");
  }

  function saveOutcome() {
    if (!outcomeFor) return;
    recordSiteVisitOutcome(lead.id, outcomeFor.id, outcomeFor.outcome, feedback);
    setOutcomeFor(null);
    setFeedback("");
  }

  const assigneeOptions = isManager ? Array.from(new Set([lead.owner, ...owners])) : [currentUser];

  return (
    <div className="space-y-4">
      <form onSubmit={handleSchedule} className="space-y-2.5 rounded-lg border border-[#e5e7eb] p-3">
        <p className="flex items-center gap-1.5 text-[12px] font-semibold text-zinc-900">
          <CalendarClock className="size-3.5 text-[#6d28d9]" />
          {pending ? "Reschedule site visit" : "Schedule a site visit"}
        </p>
        {pending && (
          <p className="text-[11px] text-amber-700">
            Saving will cancel the visit on {pending.date} at {pending.time} and move the lead to Rescheduled.
          </p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1 text-[11px] text-zinc-500">
            Date
            <input type="date" required min={localToday()} value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
          </label>
          <label className="space-y-1 text-[11px] text-zinc-500">
            Time
            <input type="time" required value={time} onChange={(e) => setTime(e.target.value)} className={inputCls} />
          </label>
          <label className="space-y-1 text-[11px] text-zinc-500">
            Project
            <select value={project} onChange={(e) => setProject(e.target.value)} className={inputCls}>
              {PROJECTS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-[11px] text-zinc-500">
            Salesperson
            <select
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
              disabled={!isManager}
              className={`${inputCls} disabled:opacity-70`}
            >
              {assigneeOptions.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="block space-y-1 text-[11px] text-zinc-500">
          Notes (optional)
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Client bringing parents, wants sample flat"
            className={inputCls}
          />
        </label>
        {error && <p role="alert" className="text-[11px] text-rose-600">{error}</p>}
        <button type="submit" className="rounded-md bg-[#6d28d9] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#5b21b6]">
          {pending ? "Reschedule visit" : "Schedule visit"}
        </button>
      </form>

      <div className="space-y-2">
        <p className="text-[12px] font-semibold text-zinc-900">Visit history ({visits.length})</p>
        {visits.length === 0 && (
          <p className="rounded-lg border border-dashed border-[#e5e7eb] py-5 text-center text-[12px] text-zinc-400">
            No site visits yet.
          </p>
        )}
        {visits.map((visit) => (
          <div key={visit.id} className="space-y-2 rounded-lg border border-[#e5e7eb] p-3 text-[12px]">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium text-zinc-900">{visit.date} · {visit.time}</p>
                <p className="truncate text-[11px] text-zinc-500">{visit.project} · with {visit.assignee}</p>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-medium ${STATUS_STYLE[visit.status]}`}>
                {visit.status}
              </span>
            </div>
            {visit.notes && <p className="text-[11.5px] text-zinc-600">Note: {visit.notes}</p>}
            {visit.feedback && <p className="text-[11.5px] text-zinc-600">Feedback: {visit.feedback}</p>}

            {visit.status === "Scheduled" && outcomeFor?.id !== visit.id && (
              <div className="flex flex-wrap gap-1.5">
                <a
                  href={whatsAppReminderUrl(lead, visit)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                >
                  <MessageCircle className="size-3" /> WhatsApp reminder
                </a>
                <button type="button" onClick={() => setOutcomeFor({ id: visit.id, outcome: "Completed" })} className="flex items-center gap-1 rounded-md border border-[#e5e7eb] px-2 py-1 text-[11px] text-zinc-700 hover:bg-zinc-50">
                  <CheckCircle2 className="size-3 text-emerald-600" /> Completed
                </button>
                <button type="button" onClick={() => setOutcomeFor({ id: visit.id, outcome: "No-show" })} className="flex items-center gap-1 rounded-md border border-[#e5e7eb] px-2 py-1 text-[11px] text-zinc-700 hover:bg-zinc-50">
                  <UserX className="size-3 text-amber-600" /> No-show
                </button>
                <button type="button" onClick={() => setOutcomeFor({ id: visit.id, outcome: "Cancelled" })} className="flex items-center gap-1 rounded-md border border-[#e5e7eb] px-2 py-1 text-[11px] text-zinc-700 hover:bg-zinc-50">
                  <XCircle className="size-3 text-zinc-500" /> Cancel
                </button>
              </div>
            )}

            {outcomeFor?.id === visit.id && (
              <div className="space-y-2 rounded-md bg-[#f8f9fb] p-2">
                <label className="block space-y-1 text-[11px] text-zinc-500">
                  {outcomeFor.outcome === "Completed" ? "How did the visit go? (client feedback)" : `Reason for ${outcomeFor.outcome.toLowerCase()}`}
                  <textarea
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    rows={2}
                    autoFocus
                    className={inputCls}
                  />
                </label>
                <div className="flex gap-1.5">
                  <button type="button" onClick={saveOutcome} className="rounded-md bg-[#6d28d9] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#5b21b6]">
                    Save as {outcomeFor.outcome}
                  </button>
                  <button type="button" onClick={() => { setOutcomeFor(null); setFeedback(""); }} className="rounded-md px-2.5 py-1 text-[11px] text-zinc-600 hover:bg-zinc-200">
                    Back
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
