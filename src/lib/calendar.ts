import type { Lead, LeadTask, SiteVisit } from "@/lib/data";

/**
 * Calendar events are not stored separately: they are read from each lead's
 * site visits, next follow-up and tasks, so the calendar and the lead stay in sync.
 */
export type CalendarEventKind = "visit" | "followup" | "task";

type EventBase = {
  /** Unique across kinds, e.g. "visit:<id>". */
  id: string;
  lead: Lead;
  /** yyyy-mm-dd */
  date: string;
  /** HH:mm (24-hour) for timed events, "" for all-day ones. */
  time: string;
  title: string;
  /** Person responsible: visit assignee, task assignee or lead owner. */
  person: string;
  /** Finished, cancelled or otherwise closed. */
  done: boolean;
};

export type CalendarEvent =
  | (EventBase & { kind: "visit"; visit: SiteVisit })
  | (EventBase & { kind: "followup" })
  | (EventBase & { kind: "task"; task: LeadTask });

export const KIND_LABEL: Record<CalendarEventKind, string> = {
  visit: "Site visit",
  followup: "Follow-up",
  task: "Task",
};

export const KIND_STYLE: Record<CalendarEventKind, { chip: string; dot: string; block: string }> = {
  visit: { chip: "bg-[#ece9fd] text-[#5b4fd6]", dot: "bg-[#7c6cf2]", block: "border-[#7c6cf2] bg-[#ece9fd] text-[#3f3496]" },
  followup: { chip: "bg-[#fdebd8] text-[#b45f17]", dot: "bg-[#f29a4a]", block: "border-[#f29a4a] bg-[#fdebd8] text-[#8a4710]" },
  task: { chip: "bg-[#e0f0fd] text-[#2f7cbd]", dot: "bg-[#5aa7e8]", block: "border-[#5aa7e8] bg-[#e0f0fd] text-[#235f91]" },
};

export function buildEvents(leads: Lead[]): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  for (const lead of leads) {
    for (const visit of lead.siteVisits ?? []) {
      if (!visit.date) continue;
      events.push({
        kind: "visit",
        id: `visit:${visit.id}`,
        lead,
        visit,
        date: visit.date,
        time: visit.time || "",
        title: `${lead.name} · Site visit`,
        person: visit.assignee || lead.owner,
        done: visit.status !== "Scheduled",
      });
    }
    if (lead.recordStatus === "Open" && lead.nextFollowUp) {
      events.push({
        kind: "followup",
        id: `followup:${lead.id}`,
        lead,
        date: lead.nextFollowUp.slice(0, 10),
        time: "",
        title: `${lead.name} · Follow-up`,
        person: lead.owner,
        done: false,
      });
    }
    for (const task of lead.tasks) {
      if (!task.dueDate) continue;
      events.push({
        kind: "task",
        id: `task:${task.id}`,
        lead,
        task,
        date: task.dueDate.slice(0, 10),
        time: "",
        title: task.title,
        person: task.assignee || lead.owner,
        done: task.completed,
      });
    }
  }
  return events.sort(compareEvents);
}

/** All-day items first, then by time, then by title. */
export function compareEvents(a: CalendarEvent, b: CalendarEvent) {
  return a.date.localeCompare(b.date) || a.time.localeCompare(b.time) || a.title.localeCompare(b.title);
}

/** An open item whose date has passed. */
export function isOverdue(e: CalendarEvent, today: string) {
  return !e.done && e.date < today;
}

// ---- date helpers (local time, "yyyy-mm-dd" keys) ----

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const parseDay = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (key: string, n: number) => {
  const d = parseDay(key);
  return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
};

export const addMonths = (key: string, n: number) => {
  const d = parseDay(key);
  // Clamp to the last day so Jan 31 + 1 month lands on Feb 28/29, not March.
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
  return dayKey(new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last)));
};

/** Monday of the week containing the day. */
export const startOfWeek = (key: string) => {
  const d = parseDay(key);
  return addDays(key, -((d.getDay() + 6) % 7));
};

export function formatTime(t: string) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
}
