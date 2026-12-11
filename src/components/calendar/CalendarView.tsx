"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, ChevronLeft, ChevronRight, Plus, Search } from "lucide-react";
import { useLeadsStore } from "@/components/LeadsProvider";
import {
  KIND_LABEL, KIND_STYLE, addDays, addMonths, buildEvents, dayKey, formatTime, isOverdue, parseDay, startOfWeek,
  type CalendarEvent, type CalendarEventKind,
} from "@/lib/calendar";
import { EventModal, type EventModalState } from "./EventModal";

type View = "month" | "week" | "day" | "agenda";
const VIEWS: View[] = ["month", "week", "day", "agenda"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HOUR_START = 7;
const HOUR_END = 22; // exclusive
const SLOT_PX = 48;
const AGENDA_DAYS = 30;
const DRAG_TYPE = "application/x-crm-event";

const card = "rounded-[22px] bg-white shadow-[0_8px_30px_-14px_rgba(76,61,160,0.18)]";

// Today's date only exists in the browser; the prerendered page shows a placeholder.
const noopSubscribe = () => () => {};
function useToday() {
  return useSyncExternalStore(noopSubscribe, () => dayKey(new Date()), () => null);
}

const isDayKey = (v: string | null): v is string => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);
const pad = (n: number) => String(n).padStart(2, "0");

export function CalendarView() {
  const today = useToday();
  if (!today) return <div className={`${card} m-4 h-[600px] animate-pulse lg:mx-2`} aria-busy="true" />;
  return <CalendarInner today={today} />;
}

function CalendarInner({ today }: { today: string }) {
  const params = useSearchParams();
  const { leads, owners, isManager, currentUser, scheduleSiteVisit, updateLeadFields } = useLeadsStore();

  const [view, setView] = useState<View>(() => {
    const v = params.get("view");
    return VIEWS.includes(v as View) ? (v as View) : "month";
  });
  const [cursor, setCursor] = useState(() => {
    const d = params.get("date");
    return isDayKey(d) ? d : today;
  });
  const [kinds, setKinds] = useState<Record<CalendarEventKind, boolean>>({ visit: true, followup: true, task: true });
  const [showDone, setShowDone] = useState(false);
  const [person, setPerson] = useState(isManager ? "All" : currentUser);
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState<EventModalState | null>(null);
  const [notice, setNotice] = useState("");

  const allEvents = useMemo(() => buildEvents(leads), [leads]);
  const events = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allEvents.filter(
      (e) =>
        kinds[e.kind] &&
        (showDone || !e.done) &&
        (person === "All" || e.person === person) &&
        (!q || e.title.toLowerCase().includes(q) || e.lead.name.toLowerCase().includes(q) || e.lead.phone.includes(q)),
    );
  }, [allEvents, kinds, showDone, person, query]);

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const e of events) {
      const list = map.get(e.date);
      if (list) list.push(e);
      else map.set(e.date, [e]);
    }
    return map;
  }, [events]);

  const mine = useMemo(() => allEvents.filter((e) => person === "All" || e.person === person), [allEvents, person]);
  const todayEvents = mine.filter((e) => e.date === today && !e.done);
  const overdue = mine.filter((e) => isOverdue(e, today));

  // ---- navigation ----
  const step = useCallback(
    (dir: 1 | -1) =>
      setCursor((c) => (view === "month" ? addMonths(c, dir) : view === "week" ? addDays(c, 7 * dir) : view === "day" ? addDays(c, dir) : addDays(c, AGENDA_DAYS * dir))),
    [view],
  );
  const openDay = (d: string) => { setCursor(d); setView("day"); };
  const openCreate = (date: string, time = "") => setModal({ mode: "create", date, time });

  // Keyboard shortcuts, ignored while typing or while the event window is open.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement;
      if (modal || e.metaKey || e.ctrlKey || e.altKey || t.closest("input, textarea, select, [contenteditable]")) return;
      const k = e.key.toLowerCase();
      if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "ArrowRight") step(1);
      else if (k === "t") setCursor(today);
      else if (k === "m") setView("month");
      else if (k === "w") setView("week");
      else if (k === "d") setView("day");
      else if (k === "a") setView("agenda");
      else if (k === "n") openCreate(cursor);
      else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal, step, today, cursor]);

  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(id);
  }, [notice]);

  // ---- drag to reschedule ----
  const moveEvent = useCallback(
    (eventId: string, date: string, time?: string) => {
      const ev = allEvents.find((e) => e.id === eventId);
      if (!ev || ev.done) return;
      if (ev.kind === "visit") {
        const nextTime = time ?? ev.visit.time;
        if (ev.date === date && ev.visit.time === nextTime) return;
        if (date < today) return setNotice("A site visit can't be moved into the past.");
        scheduleSiteVisit({ leadId: ev.lead.id, date, time: nextTime, project: ev.visit.project, assignee: ev.visit.assignee, notes: ev.visit.notes });
        setNotice(`Visit with ${ev.lead.name} moved to ${date} ${formatTime(nextTime)}.`);
      } else if (ev.kind === "followup") {
        if (ev.date === date) return;
        updateLeadFields(ev.lead.id, { nextFollowUp: date }, `${currentUser} moved next follow-up to ${date}`);
        setNotice(`Follow-up with ${ev.lead.name} moved to ${date}.`);
      } else {
        if (ev.date === date) return;
        const tasks = ev.lead.tasks.map((t) => (t.id === ev.task.id ? { ...t, dueDate: date } : t));
        updateLeadFields(ev.lead.id, { tasks }, `${currentUser} moved task "${ev.task.title}" to ${date}`);
        setNotice(`Task moved to ${date}.`);
      }
    },
    [allEvents, today, scheduleSiteVisit, updateLeadFields, currentUser],
  );

  const dropProps = (date: string, time?: string) => ({
    onDragOver: (e: React.DragEvent) => {
      if (e.dataTransfer.types.includes(DRAG_TYPE)) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; }
    },
    onDrop: (e: React.DragEvent) => {
      const id = e.dataTransfer.getData(DRAG_TYPE);
      if (id) { e.preventDefault(); moveEvent(id, date, time); }
    },
  });

  const chipProps = (ev: CalendarEvent) => ({
    ev,
    today,
    onOpen: () => setModal({ mode: "edit", event: ev }),
  });

  // ---- title ----
  const cur = parseDay(cursor);
  const title = (() => {
    if (view === "month") return `${MONTHS[cur.getMonth()]} ${cur.getFullYear()}`;
    if (view === "day") return `${WEEKDAYS[(cur.getDay() + 6) % 7]}, ${cur.getDate()} ${MONTHS[cur.getMonth()]} ${cur.getFullYear()}`;
    const start = view === "week" ? startOfWeek(cursor) : cursor;
    const end = addDays(start, view === "week" ? 6 : AGENDA_DAYS - 1);
    const s = parseDay(start), e = parseDay(end);
    return `${s.getDate()} ${MONTHS[s.getMonth()].slice(0, 3)} – ${e.getDate()} ${MONTHS[e.getMonth()].slice(0, 3)} ${e.getFullYear()}`;
  })();

  return (
    <div className="space-y-4 px-4 pb-4 lg:px-2">
      {/* Summary strip */}
      <div className="flex flex-wrap items-center gap-2 text-[12px]">
        <span className="rounded-lg bg-white px-3 py-1.5 font-semibold text-[#3a3852] shadow-sm">
          Today: {todayEvents.filter((e) => e.kind === "visit").length} visits · {todayEvents.filter((e) => e.kind === "followup").length} follow-ups · {todayEvents.filter((e) => e.kind === "task").length} tasks
        </span>
        {overdue.length > 0 && (
          <button
            type="button"
            onClick={() => { setView("agenda"); setCursor(today); setShowDone(false); }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-100"
          >
            <AlertTriangle className="size-3.5" aria-hidden /> {overdue.length} overdue
          </button>
        )}
        {notice && <span role="status" className="rounded-lg bg-[#ece9fd] px-3 py-1.5 font-semibold text-[#5b4fd6]">{notice}</span>}
      </div>

      <section className={`${card} p-4`}>
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setCursor(today)} className="rounded-lg border border-[#e7e4f5] px-3 py-1.5 text-[12.5px] font-semibold text-[#3a3852] hover:bg-[#f7f6fd]">Today</button>
          <button type="button" onClick={() => step(-1)} aria-label="Previous" className="grid size-8 place-items-center rounded-lg text-[#3a3852] hover:bg-[#f2f0fd]"><ChevronLeft className="size-4" /></button>
          <button type="button" onClick={() => step(1)} aria-label="Next" className="grid size-8 place-items-center rounded-lg text-[#3a3852] hover:bg-[#f2f0fd]"><ChevronRight className="size-4" /></button>
          <h2 className="mr-auto text-[17px] font-bold text-[#1c1a33]" aria-live="polite">{title}</h2>

          <div role="group" aria-label="Calendar view" className="flex rounded-lg border border-[#efedf7] p-0.5">
            {VIEWS.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                aria-pressed={view === v}
                className={`rounded-md px-3 py-1 text-[12px] font-semibold capitalize ${view === v ? "bg-[#ece9fd] text-[#5b4fd6]" : "text-[#8d8ba3] hover:text-[#55536b]"}`}
              >
                {v}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => openCreate(view === "month" || view === "agenda" ? (cursor < today ? today : cursor) : cursor)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#7c6cf2] px-3.5 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#6a5ae0]"
          >
            <Plus className="size-4" aria-hidden /> New event
          </button>
        </div>

        {/* Filters */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#f0eef8] pt-3 text-[12px]">
          {(["visit", "followup", "task"] as const).map((k) => (
            <label key={k} className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold ${kinds[k] ? KIND_STYLE[k].chip : "bg-zinc-50 text-zinc-400"}`}>
              <input type="checkbox" className="sr-only" checked={kinds[k]} onChange={(e) => setKinds((s) => ({ ...s, [k]: e.target.checked }))} />
              <span className={`size-2 rounded-full ${kinds[k] ? KIND_STYLE[k].dot : "bg-zinc-300"}`} aria-hidden />
              {KIND_LABEL[k]}s
            </label>
          ))}
          <label className="inline-flex cursor-pointer items-center gap-1.5 px-1.5 font-medium text-[#55536b]">
            <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} className="accent-[#7c6cf2]" />
            Show completed
          </label>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {isManager && (
              <select aria-label="Filter by person" value={person} onChange={(e) => setPerson(e.target.value)} className="rounded-lg border border-[#e7e4f5] bg-white px-2 py-1.5 text-[12px] text-[#3a3852]">
                <option value="All">Everyone</option>
                {owners.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            )}
            <span className="relative">
              <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-[#a5a3b8]" aria-hidden />
              <input
                type="search"
                aria-label="Search events"
                placeholder="Search lead or task"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-44 rounded-lg border border-[#e7e4f5] py-1.5 pl-7 pr-2 text-[12px] focus:border-[#7c6cf2] focus:outline-none"
              />
            </span>
          </div>
        </div>

        <div className="mt-3">
          {view === "month" && (
            <MonthGrid cursor={cursor} today={today} byDay={byDay} onOpenDay={openDay} onCreate={openCreate} dropProps={dropProps} chipProps={chipProps} />
          )}
          {(view === "week" || view === "day") && (
            <TimeGrid
              days={view === "week" ? Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(cursor), i)) : [cursor]}
              today={today}
              byDay={byDay}
              onOpenDay={openDay}
              onCreate={openCreate}
              dropProps={dropProps}
              chipProps={chipProps}
            />
          )}
          {view === "agenda" && (
            <Agenda start={cursor} today={today} events={events} onCreate={openCreate} chipProps={chipProps} />
          )}
        </div>

        <p className="mt-3 text-[11px] text-[#a5a3b8]">
          Drag an event to another day or time to reschedule. Click an empty slot to add one. Shortcuts: ← → move, T today, M/W/D/A views, N new event.
        </p>
      </section>

      {modal && <EventModal state={modal} today={today} onClose={() => setModal(null)} />}
    </div>
  );
}

type DropProps = (date: string, time?: string) => { onDragOver: (e: React.DragEvent) => void; onDrop: (e: React.DragEvent) => void };
type ChipPropsFn = (ev: CalendarEvent) => { ev: CalendarEvent; today: string; onOpen: () => void };

function EventChip({ ev, today, onOpen, compact = false }: { ev: CalendarEvent; today: string; onOpen: () => void; compact?: boolean }) {
  const late = isOverdue(ev, today);
  return (
    <button
      type="button"
      draggable={!ev.done}
      onDragStart={(e) => { e.dataTransfer.setData(DRAG_TYPE, ev.id); e.dataTransfer.effectAllowed = "move"; }}
      onClick={(e) => { e.stopPropagation(); onOpen(); }}
      title={`${KIND_LABEL[ev.kind]}: ${ev.title}${ev.time ? ` at ${formatTime(ev.time)}` : ""}${late ? " (overdue)" : ""}`}
      className={`flex w-full min-w-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-left text-[11px] font-semibold ${KIND_STYLE[ev.kind].chip} ${ev.done ? "line-through opacity-50" : "cursor-grab active:cursor-grabbing"} ${late ? "ring-1 ring-rose-300" : ""}`}
    >
      {late && <span className="size-1.5 shrink-0 rounded-full bg-rose-500" aria-hidden />}
      {ev.time && !compact && <span className="shrink-0 font-bold">{formatTime(ev.time)}</span>}
      <span className="truncate">{ev.kind === "task" ? ev.title : ev.lead.name}</span>
    </button>
  );
}

// ---------------------------------------------------------------- month

function MonthGrid({
  cursor, today, byDay, onOpenDay, onCreate, dropProps, chipProps,
}: {
  cursor: string; today: string; byDay: Map<string, CalendarEvent[]>;
  onOpenDay: (d: string) => void; onCreate: (d: string) => void; dropProps: DropProps; chipProps: ChipPropsFn;
}) {
  const cur = parseDay(cursor);
  const first = dayKey(new Date(cur.getFullYear(), cur.getMonth(), 1));
  const start = startOfWeek(first);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const MAX = 3;

  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[640px] grid-cols-7 overflow-hidden rounded-xl border border-[#f0eef8]">
        {WEEKDAYS.map((d) => (
          <div key={d} className="border-b border-[#f0eef8] bg-[#faf9fe] py-2 text-center text-[11px] font-semibold text-[#8d8ba3]">{d}</div>
        ))}
        {cells.map((d) => {
          const date = parseDay(d);
          const inMonth = date.getMonth() === cur.getMonth();
          const list = byDay.get(d) ?? [];
          const isToday = d === today;
          return (
            <div
              key={d}
              {...dropProps(d)}
              onClick={() => onCreate(d)}
              className={`group min-h-[104px] cursor-pointer border-b border-r border-[#f0eef8] p-1.5 transition-colors hover:bg-[#faf9fe] [&:nth-child(7n+7)]:border-r-0 ${inMonth ? "" : "bg-[#fcfcfe]"}`}
            >
              <div className="mb-1 flex items-center justify-between">
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onOpenDay(d); }}
                  aria-label={`Open ${d}`}
                  className={`grid size-6 place-items-center rounded-full text-[11.5px] font-semibold ${isToday ? "bg-[#7c6cf2] text-white" : inMonth ? "text-[#3a3852] hover:bg-[#ece9fd]" : "text-[#cfcde0]"}`}
                >
                  {date.getDate()}
                </button>
                <Plus className="size-3.5 text-[#b3b1c4] opacity-0 group-hover:opacity-100" aria-hidden />
              </div>
              <div className="space-y-0.5">
                {list.slice(0, MAX).map((ev) => <EventChip key={ev.id} {...chipProps(ev)} />)}
                {list.length > MAX && (
                  <button type="button" onClick={(e) => { e.stopPropagation(); onOpenDay(d); }} className="px-1.5 text-[11px] font-semibold text-[#7c6cf2] hover:underline">
                    +{list.length - MAX} more
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- week / day

function TimeGrid({
  days, today, byDay, onOpenDay, onCreate, dropProps, chipProps,
}: {
  days: string[]; today: string; byDay: Map<string, CalendarEvent[]>;
  onOpenDay: (d: string) => void; onCreate: (d: string, time?: string) => void; dropProps: DropProps; chipProps: ChipPropsFn;
}) {
  const hours = Array.from({ length: HOUR_END - HOUR_START }, (_, i) => HOUR_START + i);
  const cols = `56px repeat(${days.length}, minmax(${days.length > 1 ? 110 : 200}px, 1fr))`;
  const [nowMin, setNowMin] = useState(() => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); });
  useEffect(() => {
    const id = setInterval(() => { const n = new Date(); setNowMin(n.getHours() * 60 + n.getMinutes()); }, 60_000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="overflow-x-auto rounded-xl border border-[#f0eef8]">
      <div style={{ gridTemplateColumns: cols }} className="grid min-w-fit">
        {/* Header */}
        <div className="border-b border-[#f0eef8] bg-[#faf9fe]" />
        {days.map((d) => {
          const date = parseDay(d);
          return (
            <button key={d} type="button" onClick={() => onOpenDay(d)} className="border-b border-l border-[#f0eef8] bg-[#faf9fe] py-2 text-center hover:bg-[#f2f0fd]">
              <span className="block text-[11px] font-semibold text-[#8d8ba3]">{WEEKDAYS[(date.getDay() + 6) % 7]}</span>
              <span className={`mx-auto mt-0.5 grid size-7 place-items-center rounded-full text-[13px] font-bold ${d === today ? "bg-[#7c6cf2] text-white" : "text-[#1c1a33]"}`}>{date.getDate()}</span>
            </button>
          );
        })}

        {/* All-day row: follow-ups and tasks */}
        <div className="border-b border-[#f0eef8] px-1 py-2 text-right text-[10px] font-medium text-[#a5a3b8]">All day</div>
        {days.map((d) => {
          const list = (byDay.get(d) ?? []).filter((e) => !e.time);
          return (
            <div key={d} {...dropProps(d)} onClick={() => onCreate(d)} className="min-h-[44px] cursor-pointer space-y-0.5 border-b border-l border-[#f0eef8] p-1 hover:bg-[#faf9fe]">
              {list.map((ev) => <EventChip key={ev.id} {...chipProps(ev)} />)}
            </div>
          );
        })}

        {/* Hours */}
        <div>
          {hours.map((h) => (
            <div key={h} style={{ height: SLOT_PX }} className="-translate-y-1.5 pr-1.5 text-right text-[10px] text-[#a5a3b8]">{formatTime(`${pad(h)}:00`)}</div>
          ))}
        </div>
        {days.map((d) => {
          const timed = (byDay.get(d) ?? []).filter((e) => e.time);
          // Same-hour events share the hour side by side.
          const groups = new Map<number, CalendarEvent[]>();
          for (const ev of timed) {
            const h = Math.min(Math.max(Number(ev.time.slice(0, 2)), HOUR_START), HOUR_END - 1);
            groups.set(h, [...(groups.get(h) ?? []), ev]);
          }
          return (
            <div key={d} className="relative border-l border-[#f0eef8]">
              {hours.map((h) => (
                <div
                  key={h}
                  {...dropProps(d, `${pad(h)}:00`)}
                  onClick={() => onCreate(d, `${pad(h)}:00`)}
                  style={{ height: SLOT_PX }}
                  className="cursor-pointer border-b border-[#f5f4fb] hover:bg-[#faf9fe]"
                  aria-label={`Add event on ${d} at ${formatTime(`${pad(h)}:00`)}`}
                />
              ))}
              {[...groups.entries()].flatMap(([, group]) =>
                group.map((ev, i) => {
                  const [h, m] = ev.time.split(":").map(Number);
                  const mins = Math.min(Math.max(h * 60 + m, HOUR_START * 60), (HOUR_END - 1) * 60);
                  const top = ((mins - HOUR_START * 60) / 60) * SLOT_PX;
                  const width = 100 / group.length;
                  const late = isOverdue(ev, today);
                  const { onOpen } = chipProps(ev);
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      draggable={!ev.done}
                      onDragStart={(e) => { e.dataTransfer.setData(DRAG_TYPE, ev.id); e.dataTransfer.effectAllowed = "move"; }}
                      onClick={onOpen}
                      style={{ top: top + 1, height: SLOT_PX - 3, left: `calc(${i * width}% + 2px)`, width: `calc(${width}% - 4px)` }}
                      className={`absolute overflow-hidden rounded-md border-l-[3px] px-1.5 py-1 text-left text-[11px] leading-tight ${KIND_STYLE[ev.kind].block} ${ev.done ? "opacity-50 line-through" : "cursor-grab"} ${late ? "ring-1 ring-rose-300" : ""}`}
                    >
                      <span className="block font-bold">{formatTime(ev.time)}</span>
                      <span className="block truncate font-semibold">{ev.lead.name}</span>
                      {ev.kind === "visit" && <span className="block truncate opacity-80">{ev.visit.project}</span>}
                    </button>
                  );
                }),
              )}
              {d === today && nowMin >= HOUR_START * 60 && nowMin < HOUR_END * 60 && (
                <div className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-rose-400" style={{ top: ((nowMin - HOUR_START * 60) / 60) * SLOT_PX }}>
                  <span className="absolute -left-1 -top-[5px] size-2 rounded-full bg-rose-400" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- agenda

function Agenda({
  start, today, events, onCreate, chipProps,
}: { start: string; today: string; events: CalendarEvent[]; onCreate: (d: string) => void; chipProps: ChipPropsFn }) {
  const end = addDays(start, AGENDA_DAYS - 1);
  const overdue = start <= today ? events.filter((e) => isOverdue(e, today)) : [];
  const inRange = events.filter((e) => e.date >= start && e.date <= end && !overdue.includes(e));
  const groups = new Map<string, CalendarEvent[]>();
  for (const e of inRange) groups.set(e.date, [...(groups.get(e.date) ?? []), e]);

  const row = (ev: CalendarEvent, prefix?: string) => {
    const { onOpen } = chipProps(ev);
    return (
      <li key={ev.id}>
        <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-[#faf9fe]">
          {prefix && <span className="w-20 shrink-0 text-[11px] font-semibold text-rose-600">{prefix}</span>}
          <span className="w-16 shrink-0 text-[12px] font-semibold text-[#55536b]">{ev.time ? formatTime(ev.time) : "All day"}</span>
          <span className={`size-2 shrink-0 rounded-full ${KIND_STYLE[ev.kind].dot}`} aria-hidden />
          <span className="min-w-0 flex-1">
            <span className={`block truncate text-[13px] font-semibold text-[#1c1a33] ${ev.done ? "line-through opacity-60" : ""}`}>{ev.title}</span>
            <span className="block truncate text-[11.5px] text-[#8d8ba3]">
              {KIND_LABEL[ev.kind]}{ev.kind === "task" ? ` · ${ev.lead.name}` : ""}{ev.kind === "visit" ? ` · ${ev.visit.project} · ${ev.visit.status}` : ""} · {ev.person}
            </span>
          </span>
        </button>
      </li>
    );
  };

  const label = (d: string) => {
    const date = parseDay(d);
    const rel = d === today ? "Today · " : d === addDays(today, 1) ? "Tomorrow · " : "";
    return `${rel}${WEEKDAYS[(date.getDay() + 6) % 7]}, ${date.getDate()} ${MONTHS[date.getMonth()]}`;
  };

  return (
    <div className="space-y-4">
      {overdue.length > 0 && (
        <section>
          <h3 className="mb-1.5 text-[12.5px] font-bold text-rose-700">Overdue ({overdue.length})</h3>
          <ul className="divide-y divide-[#f0eef8] rounded-xl border border-rose-100">
            {overdue.map((ev) => row(ev, ev.date))}
          </ul>
        </section>
      )}
      {[...groups.entries()].map(([d, list]) => (
        <section key={d}>
          <div className="mb-1.5 flex items-center justify-between">
            <h3 className={`text-[12.5px] font-bold ${d === today ? "text-[#5b4fd6]" : "text-[#1c1a33]"}`}>{label(d)}</h3>
            <button type="button" onClick={() => onCreate(d < today ? today : d)} className="text-[11.5px] font-semibold text-[#7c6cf2] hover:underline">+ Add</button>
          </div>
          <ul className="divide-y divide-[#f0eef8] rounded-xl border border-[#f0eef8]">
            {list.map((ev) => row(ev))}
          </ul>
        </section>
      ))}
      {groups.size === 0 && overdue.length === 0 && (
        <p className="rounded-xl border border-dashed border-[#e7e4f5] py-10 text-center text-[12.5px] text-[#a5a3b8]">
          Nothing scheduled in the next {AGENDA_DAYS} days.
        </p>
      )}
    </div>
  );
}
