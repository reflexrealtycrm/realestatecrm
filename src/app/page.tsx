"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  GitBranch,
  House,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useLeadsStore } from "@/components/LeadsProvider";
import { Topbar } from "@/components/Topbar";
import { LEAD_STAGES } from "@/lib/data";

const ACCENT = "#7c6cf2";
const DAY_MS = 86_400_000;
const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const card = "rounded-[22px] bg-white shadow-[0_8px_30px_-14px_rgba(76,61,160,0.18)]";

/** "yyyy-mm-dd" in local time. */
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// Today's date only exists in the browser; the prerendered page shows the frame without it.
const noopSubscribe = () => () => {};
function useToday() {
  return useSyncExternalStore(noopSubscribe, () => dayKey(new Date()), () => null);
}

type Counts = { properties: { all: number; active: number; sold: number } };

/** Small summary numbers for the Properties card. */
function useInventoryCounts() {
  const [counts, setCounts] = useState<Counts | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/properties?pageSize=1", { cache: "no-store", signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((props) =>
        setCounts({
          properties: { all: props.counts.views.all, active: props.counts.views.active, sold: props.counts.views.sold },
        }),
      )
      .catch(() => { /* cards show "—" when the database is unavailable */ });
    return () => controller.abort();
  }, []);
  return counts;
}

const fmt = (n: number | undefined) => (n == null ? "—" : n >= 1000 ? `${+(n / 1000).toFixed(1)}k` : String(n));
const pct = (part: number | undefined, whole: number | undefined) => (part == null || !whole ? 0 : Math.round((part / whole) * 100));

export default function DashboardPage() {
  const { leads, currentUser, overdueLeadsCount } = useLeadsStore();
  const today = useToday();
  const counts = useInventoryCounts();
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const firstName = currentUser.split(" ")[0] || "there";

  const open = leads.filter((l) => l.recordStatus === "Open");
  const contacted = leads.filter((l) => l.stage !== "New Lead");
  const booked = leads.filter((l) => l.stage === "Booked");
  const visitsScheduled = leads.filter((l) => l.stage === "Site Visit Scheduled").length;

  return (
    <div className="flex flex-1 flex-col">
      <Topbar title={`Welcome back, ${firstName}!`} />

      <div className="grid flex-1 grid-cols-1 gap-4 px-4 pb-4 lg:px-2 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-4">
          {/* Pipeline cards */}
          <section>
            <SectionHead title="Your Pipeline" href="/leads" />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <PipelineCard
                title="Leads"
                subtitle="Sales pipeline"
                icon={GitBranch}
                tone="violet"
                href="/leads"
                stats={[[Users, fmt(leads.length)], [Flame, fmt(open.length)], [TrendingUp, fmt(booked.length)]]}
                statLabels={["Total leads", "Open", "Booked"]}
                label="Contacted"
                progress={pct(contacted.length, leads.length)}
              />
              <PipelineCard
                title="Properties"
                subtitle="Inventory"
                icon={House}
                tone="amber"
                href="/properties"
                stats={[[House, fmt(counts?.properties.all)], [Flame, fmt(counts?.properties.active)], [TrendingUp, fmt(counts?.properties.sold)]]}
                statLabels={["All properties", "Active", "Sold"]}
                label="Available"
                progress={pct(counts?.properties.active, counts?.properties.all)}
              />
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <ActivityChart leads={leads} today={today} />
            <FollowUpGauge open={open.length} overdue={overdueLeadsCount} visits={visitsScheduled} />
          </div>

          {/* Recent leads */}
          <section>
            <SectionHead title="Recent Leads" href="/leads" />
            <ul className="space-y-3">
              {[...open]
                .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
                .slice(0, 4)
                .map((lead, i) => {
                  const stageIndex = LEAD_STAGES.indexOf(lead.stage);
                  // "Lost" sits after "Booked" in the stage list, so clamp to keep it within 0–100%.
                  const progress = Math.min(100, Math.round((Math.max(stageIndex, 0) / (LEAD_STAGES.indexOf("Booked") || 1)) * 100));
                  const tones = ["violet", "lime", "amber", "sky"] as const;
                  return (
                    <li key={lead.id} className={`${card} flex flex-wrap items-center gap-4 px-4 py-3 sm:flex-nowrap`}>
                      <IconTile icon={GitBranch} tone={tones[i % tones.length]} />
                      <div className="min-w-[150px] flex-1">
                        <p className="truncate text-[14px] font-bold text-[#1c1a33]">{lead.name}</p>
                        <span className={`mt-1 inline-block rounded-md px-2 py-0.5 text-[10.5px] font-semibold ${TONES[tones[i % tones.length]].chip}`}>
                          {lead.stage}
                        </span>
                      </div>
                      <div className="hidden w-32 sm:block">
                        <p className="text-[11px] font-medium text-[#a5a3b8]">Follow-up</p>
                        <p className="truncate text-[13px] font-semibold text-[#3a3852]">{lead.followUpLabel || "Not set"}</p>
                      </div>
                      <div className="hidden w-36 md:block">
                        <p className="text-[11px] font-medium text-[#a5a3b8]">Owner</p>
                        <p className="truncate text-[13px] font-semibold text-[#3a3852]">{lead.owner || "Unassigned"}</p>
                      </div>
                      <div className="flex w-36 items-center gap-2.5">
                        <span className="w-9 text-[13px] font-bold text-[#1c1a33]">{progress}%</span>
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#eeecf8]">
                          <span className="block h-full rounded-full" style={{ width: `${progress}%`, background: ACCENT }} />
                        </span>
                      </div>
                      <Link
                        href={`/leads?leadId=${encodeURIComponent(lead.id)}`}
                        className="ml-auto inline-flex h-8 items-center rounded-lg border border-[#c9c2fa] px-4 text-[12.5px] font-semibold text-[#5b4fd6] transition-colors hover:bg-[#f2f0fd]"
                      >
                        {lead.stage === "New Lead" ? "Start" : "Continue"}
                      </Link>
                    </li>
                  );
                })}
              {open.length === 0 && (
                <li className={`${card} px-4 py-8 text-center text-[13px] text-[#8d8ba3]`}>No open leads yet.</li>
              )}
            </ul>
          </section>
        </div>

        {/* Right column */}
        <div className="space-y-4">
          <MiniCalendar leads={leads} today={today} selectedDay={selectedDay} onSelectDay={setSelectedDay} />
          <EventsCard leads={leads} today={today} selectedDay={selectedDay} onClearDay={() => setSelectedDay(null)} />
        </div>
      </div>
    </div>
  );
}

const TONES = {
  violet: { tile: "bg-[#ece9fd] text-[#7c6cf2]", bar: "#8b7cf6", chip: "bg-[#ece9fd] text-[#6a5ae0]" },
  lime: { tile: "bg-[#eef8d4] text-[#7a9a1c]", bar: "#a3cf3a", chip: "bg-[#eef8d4] text-[#678414]" },
  amber: { tile: "bg-[#fdebd8] text-[#e0832f]", bar: "#f29a4a", chip: "bg-[#fdebd8] text-[#c46b1e]" },
  sky: { tile: "bg-[#e0f0fd] text-[#3b8fd6]", bar: "#5aa7e8", chip: "bg-[#e0f0fd] text-[#2f7cbd]" },
} as const;
type Tone = keyof typeof TONES;

function SectionHead({ title, href, label = "View all" }: { title: string; href?: string; label?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between px-1">
      <h2 className="text-[17px] font-bold text-[#1c1a33]">{title}</h2>
      {href && (
        <Link href={href} className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#7c6cf2] hover:text-[#5b4fd6]">
          {label} <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      )}
    </div>
  );
}

function IconTile({ icon: Icon, tone }: { icon: LucideIcon; tone: Tone }) {
  return (
    <span className={`grid size-12 shrink-0 place-items-center rounded-2xl ${TONES[tone].tile}`}>
      <Icon className="size-6" strokeWidth={1.8} aria-hidden />
    </span>
  );
}

function PipelineCard({
  title, subtitle, icon, tone, href, stats, statLabels, label, progress,
}: {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  tone: Tone;
  href: string;
  stats: [LucideIcon, string][];
  statLabels: string[];
  label: string;
  progress: number;
}) {
  return (
    <Link href={href} className={`${card} block p-4 transition-transform hover:-translate-y-0.5`}>
      <div className="flex items-center gap-3">
        <IconTile icon={icon} tone={tone} />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold text-[#1c1a33]">{title}</p>
          <p className="truncate text-[11.5px] text-[#a5a3b8]">{subtitle}</p>
        </div>
      </div>
      <div className="mt-4 flex gap-1.5">
        {stats.map(([Icon, value], i) => (
          <span key={statLabels[i]} title={statLabels[i]} className="inline-flex min-w-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#efedf7] px-1.5 py-1 text-[11.5px] font-semibold text-[#55536b]">
            <Icon className="size-3.5 text-[#8d8ba3]" aria-hidden />
            {value}
            <span className="sr-only">{statLabels[i]}</span>
          </span>
        ))}
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#eeecf8]">
        <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${progress}%`, background: TONES[tone].bar }} />
      </div>
      <p className="mt-2 text-[11.5px] text-[#8d8ba3]">
        {label}: <span className="font-bold text-[#1c1a33]">{progress}%</span>
      </p>
    </Link>
  );
}

type DashLead = ReturnType<typeof useLeadsStore>["leads"][number];

type ActivityRange = "week" | "month";

/**
 * Lead activity (calls, notes, stage changes…): per weekday for the current week,
 * or per calendar week (W1…) for the current month.
 */
function ActivityChart({ leads, today }: { leads: DashLead[]; today: string | null }) {
  const [range, setRange] = useState<ActivityRange>("week");
  const { days, labels, max, peak } = useMemo(() => {
    let counts: number[] = Array(7).fill(0);
    let names: string[] = WEEKDAYS;
    if (today) {
      const now = new Date(`${today}T00:00:00`);
      // Both ranges bucket days from a start date; month buckets are Monday-aligned weeks.
      const first = range === "week" ? now : new Date(now.getFullYear(), now.getMonth(), 1);
      const start = new Date(first.getFullYear(), first.getMonth(), first.getDate() - ((first.getDay() + 6) % 7));
      let bucketCount = 7;
      let bucketOf = (diff: number) => diff;
      if (range === "month") {
        const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        bucketCount = Math.ceil((Math.round((last.getTime() - start.getTime()) / DAY_MS) + 1) / 7);
        bucketOf = (diff: number) => Math.floor(diff / 7);
        names = Array.from({ length: bucketCount }, (_, i) => `W${i + 1}`);
      }
      counts = Array(bucketCount).fill(0);
      for (const lead of leads) {
        for (const a of lead.activities) {
          const t = new Date(a.timestamp);
          if (range === "month" && (t.getMonth() !== now.getMonth() || t.getFullYear() !== now.getFullYear())) continue;
          const diff = Math.round((new Date(dayKey(t) + "T00:00:00").getTime() - start.getTime()) / DAY_MS);
          const b = bucketOf(diff);
          if (diff >= 0 && b < bucketCount) counts[b] += 1;
        }
      }
    }
    const top = Math.max(...counts, 1);
    return { days: counts, labels: names, max: top, peak: counts.indexOf(Math.max(...counts)) };
  }, [leads, today, range]);
  const total = days.reduce((a, b) => a + b, 0);
  // Four evenly spaced labels, without repeats when the counts are tiny.
  const ticks = [...new Set([max, Math.round((max * 2) / 3), Math.round(max / 3), 0])];

  return (
    <section className={`${card} p-5`}>
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-[17px] font-bold text-[#1c1a33]">Leads Activity</h3>
          <p className="mt-1 flex items-center gap-1.5 text-[11.5px] text-[#a5a3b8]">
            <TrendingUp className="size-3.5 text-[#43b06a]" aria-hidden />
            {total.toLocaleString("en-IN")} updates this {range}
          </p>
        </div>
        <div role="group" aria-label="Activity range" className="flex rounded-lg border border-[#efedf7] p-0.5">
          {(["week", "month"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              aria-pressed={range === r}
              className={`rounded-md px-2.5 py-0.5 text-[11.5px] font-semibold capitalize transition-colors ${
                range === r ? "bg-[#ece9fd] text-[#5b4fd6]" : "text-[#8d8ba3] hover:text-[#55536b]"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 flex h-44 gap-3">
        <div className="flex flex-col justify-between pb-6 text-[10.5px] text-[#b3b1c4]">
          {ticks.map((t, i) => <span key={i}>{fmt(t)}</span>)}
        </div>
        <div className="flex flex-1 items-end justify-between gap-2">
          {days.map((n, i) => {
            const isPeak = i === peak && n > 0;
            return (
              <div key={labels[i]} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <div className="relative flex w-full max-w-[34px] flex-1 items-end">
                  {isPeak && (
                    <span className="absolute -top-1 left-1/2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-[#1c1a33] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {n}
                    </span>
                  )}
                  <div
                    className="w-full rounded-lg transition-[height] duration-500"
                    style={{ height: `${Math.max((n / max) * 100, 6)}%`, background: isPeak ? ACCENT : "#e6e2fb" }}
                    title={`${n} updates`}
                  />
                </div>
                <span className="text-[11px] font-medium text-[#8d8ba3]">{labels[i]}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Semicircle gauge: share of open leads whose follow-up is not overdue. */
function FollowUpGauge({ open, overdue, visits }: { open: number; overdue: number; visits: number }) {
  const onTrack = open ? Math.max(0, (open - overdue) / open) : 0;
  const r = 80;
  const arc = Math.PI * r;
  return (
    <section className={`${card} flex flex-col p-5`}>
      <div className="flex items-center justify-between">
        <h3 className="text-[17px] font-bold text-[#1c1a33]">Follow-up Health</h3>
        <Link href="/leads?filter=overdue" className="text-[12px] font-semibold text-[#7c6cf2] hover:text-[#5b4fd6]">View all</Link>
      </div>
      <div className="relative mx-auto mt-4 w-full max-w-[240px]">
        <svg viewBox="0 0 200 115" className="w-full" aria-hidden>
          <path d={`M 20 100 A ${r} ${r} 0 0 1 180 100`} fill="none" stroke="#ebe8fb" strokeWidth="14" strokeLinecap="round" />
          <path
            d={`M 20 100 A ${r} ${r} 0 0 1 180 100`}
            fill="none"
            stroke={ACCENT}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={arc}
            strokeDashoffset={arc * (1 - onTrack)}
            style={{ transition: "stroke-dashoffset 600ms ease" }}
          />
        </svg>
        <div className="absolute inset-x-0 bottom-1 text-center">
          <p className="text-[30px] font-bold leading-none tracking-tight text-[#1c1a33]">{open.toLocaleString("en-IN")}</p>
          <p className="mt-1 text-[11.5px] text-[#a5a3b8]">Open leads</p>
        </div>
      </div>
      <p className="mt-auto flex items-center justify-center gap-1.5 pt-4 text-center text-[12px] font-semibold text-[#3a3852]">
        {Math.round(onTrack * 100)}% on track · {overdue} overdue
        <Flame className="size-4 text-[#f29a4a]" aria-hidden />
      </p>
      <p className="mt-1 text-center text-[11px] text-[#a5a3b8]">{visits} site visits scheduled</p>
    </section>
  );
}

function MiniCalendar({
  leads, today, selectedDay, onSelectDay,
}: { leads: DashLead[]; today: string | null; selectedDay: string | null; onSelectDay: (day: string | null) => void }) {
  const [offset, setOffset] = useState(0);
  const base = today ? new Date(`${today}T00:00:00`) : null;
  const month = base ? new Date(base.getFullYear(), base.getMonth() + offset, 1) : null;

  const busy = useMemo(() => {
    const set = new Set<string>();
    for (const lead of leads) {
      for (const v of lead.siteVisits ?? []) if (v.status === "Scheduled") set.add(v.date);
      if (lead.recordStatus === "Open" && lead.nextFollowUp) set.add(lead.nextFollowUp.slice(0, 10));
    }
    return set;
  }, [leads]);

  const cells: { key: string; day: number; inMonth: boolean }[] = [];
  if (month) {
    const start = new Date(month.getTime() - ((month.getDay() + 6) % 7) * DAY_MS);
    for (let i = 0; i < 42; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      cells.push({ key: dayKey(d), day: d.getDate(), inMonth: d.getMonth() === month.getMonth() });
    }
  }

  return (
    <section className={`${card} p-5`}>
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => setOffset((o) => o - 1)} aria-label="Previous month" className="grid size-7 place-items-center rounded-lg text-[#3a3852] hover:bg-[#f2f0fd]">
          <ChevronLeft className="size-4" aria-hidden />
        </button>
        <Link
          href={month ? `/calendar?view=month&date=${dayKey(month)}` : "/calendar"}
          title="Open full calendar"
          className="text-[14px] font-bold text-[#1c1a33] hover:text-[#5b4fd6] hover:underline"
        >
          {month ? `${MONTHS[month.getMonth()]} ${month.getFullYear()}` : " "}
        </Link>
        <button type="button" onClick={() => setOffset((o) => o + 1)} aria-label="Next month" className="grid size-7 place-items-center rounded-lg text-[#3a3852] hover:bg-[#f2f0fd]">
          <ChevronRight className="size-4" aria-hidden />
        </button>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-y-1 text-center">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span key={i} className="pb-1 text-[11px] font-medium text-[#a5a3b8]">{d}</span>
        ))}
        {cells.map((c) => {
          const isToday = c.key === today;
          const isSelected = c.key === selectedDay;
          return (
            <span key={c.key} className="grid place-items-center">
              <button
                type="button"
                onClick={() => onSelectDay(isSelected ? null : c.key)}
                aria-pressed={isSelected}
                aria-label={`${c.key}${busy.has(c.key) ? ", has events" : ""}`}
                className={`relative grid size-8 place-items-center rounded-full text-[12px] font-semibold transition-colors ${
                  isToday
                    ? "bg-[#8b7cf6] text-white shadow-[0_6px_12px_-6px_rgba(124,108,242,0.9)]"
                    : isSelected
                      ? "bg-[#ece9fd] text-[#5b4fd6] ring-1 ring-[#8b7cf6]"
                      : `${c.inMonth ? "text-[#3a3852]" : "text-[#cfcde0]"} hover:bg-[#f2f0fd]`
                } ${isToday && isSelected ? "ring-2 ring-[#5b4fd6] ring-offset-1" : ""}`}
              >
                {String(c.day).padStart(2, "0")}
                {busy.has(c.key) && !isToday && <span className="absolute bottom-0.5 size-1 rounded-full bg-[#8b7cf6]" aria-hidden />}
              </button>
            </span>
          );
        })}
      </div>
    </section>
  );
}

/** Agenda of scheduled site visits and open-lead follow-ups: upcoming ones, or one picked calendar day. */
function EventsCard({
  leads, today, selectedDay, onClearDay,
}: { leads: DashLead[]; today: string | null; selectedDay: string | null; onClearDay: () => void }) {
  const events = useMemo(() => {
    if (!today) return [];
    const matches = (date: string) => (selectedDay ? date === selectedDay : date >= today);
    const visits = leads.flatMap((lead) =>
      (lead.siteVisits ?? [])
        .filter((v) => v.status === "Scheduled" && matches(v.date))
        .map((v) => ({ id: `v-${v.id}`, title: `${lead.name} · Site visit`, sub: v.project || lead.projectsInterestedIn, date: v.date, time: v.time, leadId: lead.id })),
    );
    const followUps = leads
      .filter((l) => l.recordStatus === "Open" && l.nextFollowUp && matches(l.nextFollowUp.slice(0, 10)))
      .map((l) => ({ id: `f-${l.id}`, title: `${l.name} · Follow-up`, sub: l.projectsInterestedIn, date: l.nextFollowUp.slice(0, 10), time: "", leadId: l.id }));
    const list = [...visits, ...followUps].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    return selectedDay ? list : list.slice(0, 6);
  }, [leads, today, selectedDay]);

  const shortDate = (d: string) => {
    const [y, m, day] = d.split("-").map(Number);
    return `${day} ${MONTHS[m - 1].slice(0, 3)}${y !== Number(today?.slice(0, 4)) ? ` ${y}` : ""}`;
  };
  const shortTime = (t: string) => {
    if (!t) return "";
    const [h, m] = t.split(":").map(Number);
    return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
  };

  return (
    <section className={`${card} p-5`}>
      <SectionHead title="Events" href="/site-visits" />
      {selectedDay && (
        <div className="mb-1 flex items-center justify-between rounded-lg bg-[#f2f0fd] px-3 py-1.5 text-[11.5px] font-semibold text-[#5b4fd6]">
          <span>Showing {shortDate(selectedDay)}</span>
          <button type="button" onClick={onClearDay} className="hover:underline">Show upcoming</button>
        </div>
      )}
      <ul className="divide-y divide-[#f0eef8]">
        {events.map((e) => (
          <li key={e.id}>
            <Link href={`/leads?leadId=${encodeURIComponent(e.leadId)}`} className="block py-3 hover:opacity-80">
              <p className="truncate text-[13px] font-bold text-[#1c1a33]">{e.title}</p>
              <p className="mt-1 flex items-center gap-3 text-[11px] text-[#a5a3b8]">
                <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" aria-hidden />{shortDate(e.date)}</span>
                {e.time && <span className="inline-flex items-center gap-1"><Clock className="size-3.5" aria-hidden />{shortTime(e.time)}</span>}
                {e.sub && <span className="truncate">{e.sub}</span>}
              </p>
            </Link>
          </li>
        ))}
        {today && events.length === 0 && (
          <li className="py-6 text-center text-[12.5px] text-[#a5a3b8]">
            {selectedDay ? "Nothing scheduled on this day." : "No upcoming visits or follow-ups."}
          </li>
        )}
      </ul>
    </section>
  );
}
