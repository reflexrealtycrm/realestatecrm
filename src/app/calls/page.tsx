"use client";

import { useState } from "react";
import Link from "next/link";
import { PhoneCall, PhoneIncoming, PhoneMissed, PhoneOutgoing, Plus } from "lucide-react";
import { useCrmCollection } from "@/components/crm-storage";
import { useLeadsStore } from "@/components/LeadsProvider";
import { StageBadge } from "@/components/StatusBadge";
import { Topbar } from "@/components/Topbar";
import { formatDateTime } from "@/lib/format";

type CallOutcome = "Connected" | "RNR (No Answer)" | "Callback Requested" | "Site Visit Booked";

type LocalCallLog = {
  id: string;
  leadId: string;
  leadName: string;
  phone: string;
  direction: "Outbound" | "Inbound";
  outcome: CallOutcome;
  duration: string;
  summary: string;
  timestamp: string;
};

const SEED_CALLS: LocalCallLog[] = [
  {
    id: "c-1",
    leadId: "ER-1098",
    leadName: "Nayantara Saxe",
    phone: "91920628173",
    direction: "Outbound",
    outcome: "Site Visit Booked",
    duration: "5m 42s",
    summary: "Confirmed Tower B 3BHK walkthrough with spouse for Dec 10.",
    timestamp: "2026-12-03T11:20:00",
  },
  {
    id: "c-2",
    leadId: "ER-1097",
    leadName: "Divij Sankaran 23",
    phone: "9792737223",
    direction: "Outbound",
    outcome: "Connected",
    duration: "4m 18s",
    summary: "Discussed ready-possession 3BHK availability in Skyline Towers.",
    timestamp: "2026-12-02T16:25:00",
  },
  {
    id: "c-3",
    leadId: "ER-1092",
    leadName: "Alisha Sant",
    phone: "6651243736",
    direction: "Outbound",
    outcome: "RNR (No Answer)",
    duration: "0m 32s",
    summary: "Ringing, no response. Sent WhatsApp brochure follow-up.",
    timestamp: "2026-12-02T10:15:00",
  },
  {
    id: "c-4",
    leadId: "ER-1082",
    leadName: "Shamik Vaidya",
    phone: "8896187858",
    direction: "Inbound",
    outcome: "Callback Requested",
    duration: "3m 10s",
    summary: "Asked for floor-rise waiver approval before issuing token cheque.",
    timestamp: "2026-12-01T18:10:00",
  },
];

export default function CallsPage() {
  const { leads, addActivity, addNote, currentUser } = useLeadsStore();
  const [calls, setCalls] = useCrmCollection<LocalCallLog>("calls", SEED_CALLS);
  const [selectedLeadId, setSelectedLeadId] = useState(leads[0]?.id ?? "");
  const [outcome, setOutcome] = useState<CallOutcome>("Connected");
  const [duration, setDuration] = useState("2m 15s");
  const [summary, setSummary] = useState("");
  const [filterOutcome, setFilterOutcome] = useState<string>("All");

  function handleLogCall(e: React.FormEvent) {
    e.preventDefault();
    const lead = leads.find((l) => l.id === selectedLeadId);
    if (!lead) return;
    const text = summary.trim() || `${outcome} call with ${lead.name}`;
    const entry: LocalCallLog = {
      id: `call-${Date.now()}`,
      leadId: lead.id,
      leadName: lead.name,
      phone: lead.phone,
      direction: "Outbound",
      outcome,
      duration: duration || "1m 00s",
      summary: text,
      timestamp: new Date().toISOString(),
    };
    setCalls((prev) => [entry, ...prev]);
    addActivity(
      lead.id,
      "call",
      `${currentUser} logged ${outcome} call (${duration})`,
      text,
    );
    addNote({
      leadId: lead.id,
      category: "Call Summary",
      content: `${outcome} (${duration}): ${text}`,
    });
    setSummary("");
  }

  const visibleCalls = calls.filter(
    (c) => filterOutcome === "All" || c.outcome === filterOutcome,
  );

  return (
    <div className="flex min-h-screen flex-col">
      <Topbar title="Calls" breadcrumb="Overview /" />

      <div className="space-y-4 p-4 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[17px] font-semibold text-zinc-900">
              Call Logs &amp; Quick Dialer ({visibleCalls.length})
            </h2>
            <p className="text-[12px] text-zinc-500">
              Log outbound/inbound buyer calls directly into lead timelines and notes.
            </p>
          </div>

          <select
            value={filterOutcome}
            onChange={(e) => setFilterOutcome(e.target.value)}
            className="rounded-md border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-xs text-zinc-700"
          >
            <option value="All">All Outcomes</option>
            <option value="Connected">Connected</option>
            <option value="RNR (No Answer)">RNR (No Answer)</option>
            <option value="Callback Requested">Callback Requested</option>
            <option value="Site Visit Booked">Site Visit Booked</option>
          </select>
        </div>

        {/* Quick Log Call Bar */}
        <form
          onSubmit={handleLogCall}
          className="grid grid-cols-1 gap-2.5 rounded-xl border border-[#e5e7eb] bg-white p-4 md:grid-cols-12"
        >
          <select
            aria-label="Select lead to log call"
            value={selectedLeadId}
            onChange={(e) => setSelectedLeadId(e.target.value)}
            className="rounded-md border border-[#e5e7eb] px-2.5 py-1.5 text-xs md:col-span-3"
          >
            {leads.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name} ({l.phone})
              </option>
            ))}
          </select>

          <select
            aria-label="Call outcome"
            value={outcome}
            onChange={(e) => setOutcome(e.target.value as CallOutcome)}
            className="rounded-md border border-[#e5e7eb] px-2.5 py-1.5 text-xs md:col-span-2"
          >
            <option value="Connected">Connected</option>
            <option value="RNR (No Answer)">RNR (No Answer)</option>
            <option value="Callback Requested">Callback Requested</option>
            <option value="Site Visit Booked">Site Visit Booked</option>
          </select>

          <input
            type="text"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            placeholder="Duration (e.g. 3m 20s)"
            className="rounded-md border border-[#e5e7eb] px-2.5 py-1.5 text-xs md:col-span-2"
          />

          <input
            type="text"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Call summary / buyer feedback..."
            className="rounded-md border border-[#e5e7eb] px-2.5 py-1.5 text-xs md:col-span-3"
          />

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#6d28d9] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#5b21b6] md:col-span-2"
          >
            <Plus className="size-3.5" />
            Log Call
          </button>
        </form>

        {/* Call History Table */}
        <div className="overflow-x-auto rounded-xl border border-[#e5e7eb] bg-white">
          <table className="w-full min-w-[760px] text-left text-[12px]">
            <thead className="border-b border-[#e5e7eb] bg-[#f8f9fb] text-[11px] font-medium text-zinc-500">
              <tr>
                <th className="px-4 py-2.5">Lead</th>
                <th className="px-3 py-2.5">Phone</th>
                <th className="px-3 py-2.5">Direction</th>
                <th className="px-3 py-2.5">Outcome</th>
                <th className="px-3 py-2.5">Duration</th>
                <th className="px-3 py-2.5">Summary</th>
                <th className="px-3 py-2.5">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef0f3]">
              {visibleCalls.map((call) => {
                const matched = leads.find((l) => l.id === call.leadId);
                return (
                  <tr key={call.id} className="hover:bg-[#f8f9fb]">
                    <td className="px-4 py-2.5">
                      <Link
                        href={`/leads?leadId=${encodeURIComponent(call.leadId)}`}
                        className="font-semibold text-[#5b21b6] hover:underline"
                      >
                        {call.leadName}
                      </Link>
                      {matched && (
                        <div className="mt-0.5">
                          <StageBadge stage={matched.stage} />
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-zinc-600">{call.phone}</td>
                    <td className="px-3 py-2.5">
                      <span className="inline-flex items-center gap-1 text-zinc-700">
                        {call.direction === "Inbound" ? (
                          <PhoneIncoming className="size-3.5 text-emerald-600" />
                        ) : call.outcome === "RNR (No Answer)" ? (
                          <PhoneMissed className="size-3.5 text-rose-500" />
                        ) : (
                          <PhoneOutgoing className="size-3.5 text-sky-600" />
                        )}
                        {call.direction}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium ${
                          call.outcome === "RNR (No Answer)"
                            ? "bg-rose-50 text-rose-700"
                            : call.outcome === "Site Visit Booked"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-zinc-100 text-zinc-700"
                        }`}
                      >
                        <PhoneCall className="size-3" />
                        {call.outcome}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-zinc-600">{call.duration}</td>
                    <td className="max-w-xs truncate px-3 py-2.5 text-zinc-700">
                      {call.summary}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-zinc-400">
                      {formatDateTime(call.timestamp)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
