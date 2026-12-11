"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ExternalLink, MessageCircle, Trash2, UserX, X, XCircle } from "lucide-react";
import { useLeadsStore, type SiteVisitOutcome } from "@/components/LeadsProvider";
import { whatsAppReminderUrl } from "@/components/leads/LeadSiteVisitsTab";
import { PROJECTS, type LeadTask } from "@/lib/data";
import { KIND_LABEL, KIND_STYLE, formatTime, type CalendarEvent, type CalendarEventKind } from "@/lib/calendar";

const inputCls =
  "w-full rounded-md border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[12.5px] text-zinc-900 focus:border-[#7c6cf2] focus:outline-none focus:ring-2 focus:ring-[#7c6cf2]/15 disabled:bg-zinc-50 disabled:text-zinc-500";
const labelCls = "mb-1 block text-[11.5px] font-medium text-zinc-600";
const primaryBtn =
  "rounded-lg bg-[#7c6cf2] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#6a5ae0] disabled:opacity-50";
const ghostBtn =
  "rounded-lg border border-[#e5e7eb] px-3 py-2 text-[12.5px] font-semibold text-zinc-700 hover:bg-zinc-50";

export type EventModalState =
  | { mode: "create"; date: string; time: string }
  | { mode: "edit"; event: CalendarEvent };

export function EventModal({
  state, today, onClose,
}: { state: EventModalState; today: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const heading = state.mode === "create" ? "New event" : KIND_LABEL[state.event.kind];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-xl border border-[#e5e7eb] bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#e5e7eb] bg-white px-5 py-3.5">
          <h2 id="event-modal-title" className="flex items-center gap-2 text-[15px] font-semibold text-zinc-900">
            {state.mode === "edit" && <span className={`size-2.5 rounded-full ${KIND_STYLE[state.event.kind].dot}`} aria-hidden />}
            {heading}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700">
            <X className="size-4" />
          </button>
        </div>
        <div className="p-5">
          {state.mode === "create" ? (
            <CreateForm date={state.date} time={state.time} today={today} onDone={onClose} />
          ) : state.event.kind === "visit" ? (
            <VisitEditor event={state.event} today={today} onDone={onClose} />
          ) : state.event.kind === "followup" ? (
            <FollowUpEditor event={state.event} onDone={onClose} />
          ) : (
            <TaskEditor event={state.event} onDone={onClose} />
          )}
        </div>
      </div>
    </div>
  );
}

function ErrorBox({ msg }: { msg: string }) {
  return msg ? <p className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] text-rose-700">{msg}</p> : null;
}

function LeadLink({ id, name }: { id: string; name: string }) {
  return (
    <Link href={`/leads?leadId=${encodeURIComponent(id)}`} className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#5b4fd6] hover:underline">
      {name} <ExternalLink className="size-3.5" aria-hidden />
    </Link>
  );
}

// ---------------------------------------------------------------- create

function CreateForm({ date: initialDate, time: initialTime, today, onDone }: { date: string; time: string; today: string; onDone: () => void }) {
  const { leads, owners, isManager, currentUser, scheduleSiteVisit, updateLeadFields, addTask } = useLeadsStore();
  const [kind, setKind] = useState<CalendarEventKind>(initialTime ? "visit" : "followup");
  const [query, setQuery] = useState("");
  const [leadId, setLeadId] = useState("");
  const [date, setDate] = useState(initialDate);
  const [time, setTime] = useState(initialTime || "11:00");
  const [project, setProject] = useState<string>(PROJECTS[0]);
  const [assignee, setAssignee] = useState(currentUser);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<LeadTask["priority"]>("Medium");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  const openLeads = useMemo(
    () => leads.filter((l) => l.recordStatus === "Open").sort((a, b) => a.name.localeCompare(b.name)),
    [leads],
  );
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? openLeads.filter((l) => l.name.toLowerCase().includes(q) || l.phone.replace(/\D/g, "").includes(q.replace(/\D/g, "") || "\u0000"))
      : openLeads;
    return list.slice(0, 50);
  }, [openLeads, query]);
  const lead = leads.find((l) => l.id === leadId);

  function pickLead(id: string) {
    setLeadId(id);
    const l = leads.find((x) => x.id === id);
    if (!l) return;
    if ((PROJECTS as readonly string[]).includes(l.projectsInterestedIn)) setProject(l.projectsInterestedIn);
    if (isManager) setAssignee(l.owner);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!lead) return setError("Choose the lead this event is for.");
    if (!date) return setError("Pick a date.");
    if (kind === "visit") {
      if (!time) return setError("Pick a time for the visit.");
      if (date < today) return setError("A site visit can't be booked in the past.");
      scheduleSiteVisit({ leadId: lead.id, date, time, project, assignee, notes });
    } else if (kind === "followup") {
      updateLeadFields(lead.id, { nextFollowUp: date }, `${currentUser} set next follow-up to ${date}`);
    } else {
      if (!title.trim()) return setError("Give the task a title.");
      addTask(lead.id, { title: title.trim(), dueDate: date, priority, assignee });
    }
    onDone();
  }

  const assigneeOptions = isManager ? Array.from(new Set([lead?.owner, ...owners].filter(Boolean) as string[])) : [currentUser];
  const pendingVisit = lead?.siteVisits?.find((v) => v.status === "Scheduled");

  return (
    <form onSubmit={submit} className="space-y-3.5">
      <ErrorBox msg={error} />
      <div role="radiogroup" aria-label="Event type" className="grid grid-cols-3 gap-1.5 rounded-lg bg-zinc-100 p-1">
        {(["visit", "followup", "task"] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={kind === k}
            onClick={() => setKind(k)}
            className={`rounded-md py-1.5 text-[12px] font-semibold ${kind === k ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-800"}`}
          >
            {KIND_LABEL[k]}
          </button>
        ))}
      </div>

      <div>
        <label htmlFor="ev-lead-search" className={labelCls}>Lead</label>
        <input id="ev-lead-search" className={inputCls} placeholder="Search by name or phone…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select
          aria-label="Choose lead"
          size={Math.min(5, Math.max(matches.length, 2))}
          value={leadId}
          onChange={(e) => pickLead(e.target.value)}
          className={`${inputCls} mt-1.5`}
        >
          {matches.map((l) => (
            <option key={l.id} value={l.id}>{l.name} · {l.phone} · {l.stage}</option>
          ))}
        </select>
        {matches.length === 0 && <p className="mt-1 text-[11.5px] text-zinc-400">No open leads match.</p>}
      </div>

      {kind === "task" && (
        <div>
          <label htmlFor="ev-title" className={labelCls}>Task</label>
          <input id="ev-title" className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Send price sheet" />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className={kind === "visit" ? "" : "col-span-2"}>
          <label htmlFor="ev-date" className={labelCls}>Date</label>
          <input id="ev-date" type="date" className={inputCls} value={date} min={kind === "visit" ? today : undefined} onChange={(e) => setDate(e.target.value)} />
        </div>
        {kind === "visit" && (
          <div>
            <label htmlFor="ev-time" className={labelCls}>Time</label>
            <input id="ev-time" type="time" className={inputCls} value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
        )}
      </div>

      {kind === "visit" && (
        <div>
          <label htmlFor="ev-project" className={labelCls}>Project</label>
          <select id="ev-project" className={inputCls} value={project} onChange={(e) => setProject(e.target.value)}>
            {PROJECTS.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
      )}

      {kind !== "followup" && (
        <div className="grid grid-cols-2 gap-3">
          <div className={kind === "task" ? "" : "col-span-2"}>
            <label htmlFor="ev-assignee" className={labelCls}>{kind === "visit" ? "Who will attend" : "Assignee"}</label>
            <select id="ev-assignee" className={inputCls} value={assignee} onChange={(e) => setAssignee(e.target.value)} disabled={!isManager}>
              {assigneeOptions.map((o) => <option key={o}>{o}</option>)}
            </select>
          </div>
          {kind === "task" && (
            <div>
              <label htmlFor="ev-priority" className={labelCls}>Priority</label>
              <select id="ev-priority" className={inputCls} value={priority} onChange={(e) => setPriority(e.target.value as LeadTask["priority"])}>
                <option>High</option><option>Medium</option><option>Low</option>
              </select>
            </div>
          )}
        </div>
      )}

      {kind === "visit" && (
        <div>
          <label htmlFor="ev-notes" className={labelCls}>Notes (optional)</label>
          <textarea id="ev-notes" rows={2} className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      )}

      {kind === "visit" && pendingVisit && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11.5px] text-amber-800">
          This lead already has a visit on {pendingVisit.date} at {formatTime(pendingVisit.time)}. Saving will reschedule it.
        </p>
      )}
      {kind === "followup" && lead?.nextFollowUp && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11.5px] text-amber-800">
          Replaces the current follow-up on {lead.nextFollowUp.slice(0, 10)}. A lead has one next follow-up.
        </p>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <button type="button" onClick={onDone} className={ghostBtn}>Cancel</button>
        <button type="submit" className={primaryBtn}>Save</button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------- site visit

const VISIT_STATUS_STYLE = {
  Scheduled: "bg-sky-50 text-sky-700",
  Completed: "bg-emerald-50 text-emerald-700",
  "No-show": "bg-amber-50 text-amber-700",
  Cancelled: "bg-zinc-100 text-zinc-600",
} as const;

function VisitEditor({ event, today, onDone }: { event: Extract<CalendarEvent, { kind: "visit" }>; today: string; onDone: () => void }) {
  const { owners, isManager, currentUser, scheduleSiteVisit, recordSiteVisitOutcome } = useLeadsStore();
  const { lead, visit } = event;
  const editable = visit.status === "Scheduled";
  const [date, setDate] = useState(visit.date);
  const [time, setTime] = useState(visit.time);
  const [project, setProject] = useState(visit.project);
  const [assignee, setAssignee] = useState(visit.assignee);
  const [notes, setNotes] = useState(visit.notes ?? "");
  const [outcome, setOutcome] = useState<SiteVisitOutcome | null>(null);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const projectOptions = Array.from(new Set([visit.project, ...PROJECTS]));
  const assigneeOptions = isManager ? Array.from(new Set([visit.assignee, lead.owner, ...owners])) : [visit.assignee, currentUser].filter((v, i, a) => a.indexOf(v) === i);
  const changed = date !== visit.date || time !== visit.time || project !== visit.project || assignee !== visit.assignee || notes !== (visit.notes ?? "");

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!date || !time) return setError("Pick a date and time.");
    if (date < today) return setError("A site visit can't be moved into the past.");
    scheduleSiteVisit({ leadId: lead.id, date, time, project, assignee, notes });
    onDone();
  }

  function saveOutcome() {
    if (!outcome) return;
    recordSiteVisitOutcome(lead.id, visit.id, outcome, feedback);
    onDone();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <LeadLink id={lead.id} name={lead.name} />
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${VISIT_STATUS_STYLE[visit.status]}`}>{visit.status}</span>
      </div>

      {!editable ? (
        <dl className="grid grid-cols-[110px_1fr] gap-y-1.5 text-[12.5px]">
          <dt className="text-zinc-500">When</dt><dd>{visit.date} · {formatTime(visit.time)}</dd>
          <dt className="text-zinc-500">Project</dt><dd>{visit.project}</dd>
          <dt className="text-zinc-500">With</dt><dd>{visit.assignee}</dd>
          {visit.feedback && (<><dt className="text-zinc-500">Feedback</dt><dd>{visit.feedback}</dd></>)}
          {visit.notes && (<><dt className="text-zinc-500">Notes</dt><dd>{visit.notes}</dd></>)}
        </dl>
      ) : (
        <form onSubmit={save} className="space-y-3">
          <ErrorBox msg={error} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="vis-date" className={labelCls}>Date</label>
              <input id="vis-date" type="date" min={today} className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <label htmlFor="vis-time" className={labelCls}>Time</label>
              <input id="vis-time" type="time" className={inputCls} value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="vis-project" className={labelCls}>Project</label>
              <select id="vis-project" className={inputCls} value={project} onChange={(e) => setProject(e.target.value)}>
                {projectOptions.map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="vis-assignee" className={labelCls}>Who will attend</label>
              <select id="vis-assignee" className={inputCls} value={assignee} onChange={(e) => setAssignee(e.target.value)} disabled={!isManager}>
                {assigneeOptions.map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="vis-notes" className={labelCls}>Notes</label>
            <textarea id="vis-notes" rows={2} className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            {visit.date >= today ? (
              <a
                href={whatsAppReminderUrl(lead, visit)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                <MessageCircle className="size-3.5" aria-hidden /> WhatsApp reminder
              </a>
            ) : <span />}
            <button type="submit" disabled={!changed} className={primaryBtn}>Reschedule</button>
          </div>
        </form>
      )}

      {editable && (
        <div className="space-y-2.5 border-t border-[#eef0f3] pt-4">
          <p className="text-[12px] font-semibold text-zinc-800">Record outcome</p>
          <div className="grid grid-cols-3 gap-2">
            {([
              ["Completed", CheckCircle2, "text-emerald-700 border-emerald-200 bg-emerald-50"],
              ["No-show", UserX, "text-amber-700 border-amber-200 bg-amber-50"],
              ["Cancelled", XCircle, "text-zinc-700 border-zinc-200 bg-zinc-50"],
            ] as const).map(([o, Icon, cls]) => (
              <button
                key={o}
                type="button"
                aria-pressed={outcome === o}
                onClick={() => setOutcome(outcome === o ? null : o)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-[12px] font-semibold ${cls} ${outcome === o ? "ring-2 ring-[#7c6cf2]" : "opacity-80 hover:opacity-100"}`}
              >
                <Icon className="size-3.5" aria-hidden /> {o}
              </button>
            ))}
          </div>
          {outcome && (
            <>
              <textarea
                aria-label="Visit feedback"
                rows={2}
                className={inputCls}
                placeholder={outcome === "Completed" ? "How did the visit go?" : "Reason (optional)"}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
              />
              <div className="flex justify-end">
                <button type="button" onClick={saveOutcome} className={primaryBtn}>Save outcome</button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- follow-up

function FollowUpEditor({ event, onDone }: { event: Extract<CalendarEvent, { kind: "followup" }>; onDone: () => void }) {
  const { updateLeadFields, currentUser } = useLeadsStore();
  const { lead } = event;
  const [date, setDate] = useState(event.date);
  const [error, setError] = useState("");

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!date) return setError("Pick a date.");
    updateLeadFields(lead.id, { nextFollowUp: date }, `${currentUser} moved next follow-up to ${date}`);
    onDone();
  }

  function clear() {
    updateLeadFields(lead.id, { nextFollowUp: "" }, `${currentUser} cleared the next follow-up`);
    onDone();
  }

  return (
    <form onSubmit={save} className="space-y-3.5">
      <ErrorBox msg={error} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <LeadLink id={lead.id} name={lead.name} />
        <span className="text-[11.5px] text-zinc-500">{lead.stage} · {lead.owner}</span>
      </div>
      <p className="text-[12px] text-zinc-500">
        {lead.phone}{lead.projectsInterestedIn ? ` · ${lead.projectsInterestedIn}` : ""}
      </p>
      <div>
        <label htmlFor="fu-date" className={labelCls}>Follow-up date</label>
        <input id="fu-date" type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div className="flex flex-wrap justify-between gap-2 pt-1">
        <button type="button" onClick={clear} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12.5px] font-semibold text-rose-600 hover:bg-rose-50">
          <Trash2 className="size-3.5" aria-hidden /> Remove follow-up
        </button>
        <div className="flex gap-2">
          {lead.phone && <a href={`tel:${lead.phone}`} className={ghostBtn}>Call</a>}
          <button type="submit" disabled={date === event.date} className={primaryBtn}>Save</button>
        </div>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------- task

function TaskEditor({ event, onDone }: { event: Extract<CalendarEvent, { kind: "task" }>; onDone: () => void }) {
  const { updateLeadFields, toggleTask, deleteTask, owners, isManager, currentUser } = useLeadsStore();
  const { lead, task } = event;
  const [title, setTitle] = useState(task.title);
  const [dueDate, setDueDate] = useState(task.dueDate.slice(0, 10));
  const [priority, setPriority] = useState(task.priority);
  const [assignee, setAssignee] = useState(task.assignee);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");

  const assigneeOptions = isManager ? Array.from(new Set([task.assignee, lead.owner, ...owners])) : [task.assignee, currentUser].filter((v, i, a) => a.indexOf(v) === i);

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return setError("Give the task a title.");
    if (!dueDate) return setError("Pick a due date.");
    const tasks = lead.tasks.map((t) => (t.id === task.id ? { ...t, title: title.trim(), dueDate, priority, assignee } : t));
    updateLeadFields(lead.id, { tasks }, `${currentUser} updated task "${title.trim()}"`);
    onDone();
  }

  return (
    <form onSubmit={save} className="space-y-3.5">
      <ErrorBox msg={error} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <LeadLink id={lead.id} name={lead.name} />
        <button
          type="button"
          onClick={() => { toggleTask(lead.id, task.id); onDone(); }}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-semibold ${task.completed ? "border-zinc-200 text-zinc-700 hover:bg-zinc-50" : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"}`}
        >
          <CheckCircle2 className="size-3.5" aria-hidden /> {task.completed ? "Reopen task" : "Mark complete"}
        </button>
      </div>
      <div>
        <label htmlFor="tk-title" className={labelCls}>Task</label>
        <input id="tk-title" className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label htmlFor="tk-date" className={labelCls}>Due</label>
          <input id="tk-date" type="date" className={inputCls} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </div>
        <div>
          <label htmlFor="tk-priority" className={labelCls}>Priority</label>
          <select id="tk-priority" className={inputCls} value={priority} onChange={(e) => setPriority(e.target.value as LeadTask["priority"])}>
            <option>High</option><option>Medium</option><option>Low</option>
          </select>
        </div>
        <div>
          <label htmlFor="tk-assignee" className={labelCls}>Assignee</label>
          <select id="tk-assignee" className={inputCls} value={assignee} onChange={(e) => setAssignee(e.target.value)} disabled={!isManager}>
            {assigneeOptions.map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
      </div>
      <div className="flex flex-wrap justify-between gap-2 pt-1">
        {confirmDelete ? (
          <span className="flex items-center gap-2 text-[12px] text-rose-700">
            Delete this task?
            <button type="button" onClick={() => { deleteTask(lead.id, task.id); onDone(); }} className="rounded-md bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700">Delete</button>
            <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-md px-2 py-1 font-semibold text-zinc-600 hover:bg-zinc-100">Keep</button>
          </span>
        ) : (
          <button type="button" onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12.5px] font-semibold text-rose-600 hover:bg-rose-50">
            <Trash2 className="size-3.5" aria-hidden /> Delete
          </button>
        )}
        <button type="submit" className={primaryBtn}>Save</button>
      </div>
    </form>
  );
}
