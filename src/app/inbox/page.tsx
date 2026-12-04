"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, MessageCircle, Search, Send } from "lucide-react";
import { useCrmCollection } from "@/components/crm-storage";
import { useLeadsStore } from "@/components/LeadsProvider";
import { StageBadge } from "@/components/StatusBadge";
import { Topbar } from "@/components/Topbar";
import { formatDateTime, getInitials } from "@/lib/format";

type Channel = "WhatsApp" | "Email";

type ThreadMsg = {
  id: string;
  leadId: string;
  channel: Channel;
  sender: "Buyer" | "Agent";
  text: string;
  timestamp: string;
};

const SEED_MESSAGES: ThreadMsg[] = [
  {
    id: "m-1",
    leadId: "ER-1098",
    channel: "WhatsApp",
    sender: "Buyer",
    text: "Hi Radhika, can you share the Tower B 3BHK east-facing floor plan before our Dec 10 visit?",
    timestamp: "2026-12-03T10:12:00",
  },
  {
    id: "m-2",
    leadId: "ER-1098",
    channel: "WhatsApp",
    sender: "Agent",
    text: "Shared the 1104 floor plan and HDFC pre-approval checklist! See you on Dec 10.",
    timestamp: "2026-12-03T10:25:00",
  },
  {
    id: "m-3",
    leadId: "ER-1082",
    channel: "Email",
    sender: "Buyer",
    text: "Please confirm if the ₹1.5L floor-rise waiver is approved for Tower A 1201.",
    timestamp: "2026-12-02T18:40:00",
  },
  {
    id: "m-4",
    leadId: "ER-1087",
    channel: "WhatsApp",
    sender: "Buyer",
    text: "We are 4 family members coming this Saturday at 11 AM for Palm Grove Villa 14.",
    timestamp: "2026-12-02T13:55:00",
  },
];

export default function InboxPage() {
  const { leads, addActivity, currentUser } = useLeadsStore();
  const [messages, setMessages] = useCrmCollection<ThreadMsg>("messages", SEED_MESSAGES);
  const [selectedLeadId, setSelectedLeadId] = useState("ER-1098");
  const [channel, setChannel] = useState<Channel>("WhatsApp");
  const [search, setSearch] = useState("");
  const [reply, setReply] = useState("");

  const activeLead = leads.find((l) => l.id === selectedLeadId) ?? leads[0];
  const filteredLeads = leads.filter((l) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      l.name.toLowerCase().includes(q) ||
      l.projectsInterestedIn.toLowerCase().includes(q)
    );
  });

  const activeThread = messages.filter(
    (m) => m.leadId === (activeLead?.id ?? ""),
  );

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!activeLead || !reply.trim()) return;
    const text = reply.trim();
    setMessages((prev) => [
      ...prev,
      {
        id: `m-${Date.now()}`,
        leadId: activeLead.id,
        channel,
        sender: "Agent",
        text,
        timestamp: new Date().toISOString(),
      },
    ]);
    addActivity(
      activeLead.id,
      channel === "WhatsApp" ? "whatsapp" : "email",
      `${currentUser} sent a ${channel} message`,
      text,
    );
    setReply("");
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Topbar title="Inbox" breadcrumb="Overview /" />

      <div className="grid flex-1 grid-cols-1 gap-4 p-4 lg:grid-cols-12 lg:p-6">
        {/* Left Thread List */}
        <section className="flex flex-col rounded-xl border border-[#e5e7eb] bg-white lg:col-span-4">
          <div className="border-b border-[#e5e7eb] p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search buyer conversations..."
                className="w-full rounded-md border border-[#e5e7eb] bg-[#f8f9fb] py-1.5 pl-8 pr-3 text-xs focus:border-[#6d28d9] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <ul className="erino-scroll max-h-[560px] divide-y divide-[#eef0f3] overflow-y-auto">
            {filteredLeads.map((lead) => {
              const lastMsg = [...messages]
                .reverse()
                .find((m) => m.leadId === lead.id);
              const selected = lead.id === activeLead?.id;
              return (
                <li key={lead.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedLeadId(lead.id)}
                    className={`flex w-full items-start gap-2.5 px-3.5 py-3 text-left transition-colors ${
                      selected ? "bg-[#ede9fe]/70" : "hover:bg-[#f8f9fb]"
                    }`}
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-zinc-800 text-[10px] font-semibold text-white">
                      {getInitials(lead.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[12.5px] font-semibold text-zinc-900">
                          {lead.name}
                        </span>
                        {lastMsg && (
                          <span className="text-[10px] text-zinc-400">
                            {lastMsg.channel}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-zinc-500">
                        {lastMsg ? lastMsg.text : lead.projectsInterestedIn}
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Right Conversation Thread */}
        {activeLead && (
          <section className="flex flex-col rounded-xl border border-[#e5e7eb] bg-white lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e7eb] px-4 py-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-[14px] font-semibold text-zinc-900">
                    {activeLead.name}
                  </h2>
                  <StageBadge stage={activeLead.stage} />
                </div>
                <p className="text-[11.5px] text-zinc-500">
                  {activeLead.phone} · {activeLead.email} · {activeLead.projectsInterestedIn}
                </p>
              </div>
              <Link
                href={`/leads?leadId=${encodeURIComponent(activeLead.id)}`}
                className="rounded-md border border-[#e5e7eb] px-2.5 py-1 text-[11.5px] font-medium text-[#5b21b6] hover:bg-[#f5f3ff]"
              >
                Open Lead Profile
              </Link>
            </div>

            <div className="erino-scroll flex-1 space-y-3 overflow-y-auto p-4">
              {activeThread.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender === "Agent" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-md rounded-xl px-3.5 py-2.5 text-[12px] ${
                      msg.sender === "Agent"
                        ? "bg-[#6d28d9] text-white"
                        : "border border-[#e5e7eb] bg-[#f8f9fb] text-zinc-900"
                    }`}
                  >
                    <p className="mb-1 flex items-center gap-1 text-[10px] opacity-80">
                      {msg.channel === "WhatsApp" ? (
                        <MessageCircle className="size-3" />
                      ) : (
                        <Mail className="size-3" />
                      )}
                      {msg.channel} · {msg.sender}
                    </p>
                    <p>{msg.text}</p>
                  </div>
                  <span className="mt-1 text-[10px] text-zinc-400">
                    {formatDateTime(msg.timestamp)}
                  </span>
                </div>
              ))}
              {activeThread.length === 0 && (
                <p className="py-12 text-center text-xs text-zinc-400">
                  No messages yet with {activeLead.name}. Send a WhatsApp or Email below.
                </p>
              )}
            </div>

            <form
              onSubmit={handleSend}
              className="flex flex-wrap items-center gap-2 border-t border-[#e5e7eb] p-3"
            >
              <select
                aria-label="Message channel"
                value={channel}
                onChange={(e) => setChannel(e.target.value as Channel)}
                className="rounded-md border border-[#e5e7eb] bg-[#f8f9fb] px-2.5 py-1.5 text-xs font-medium text-zinc-700"
              >
                <option value="WhatsApp">WhatsApp</option>
                <option value="Email">Email</option>
              </select>

              <input
                type="text"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder={`Reply via ${channel} to ${activeLead.name}...`}
                className="flex-1 rounded-md border border-[#e5e7eb] px-3 py-1.5 text-xs focus:border-[#6d28d9] focus:outline-none"
              />

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-md bg-[#6d28d9] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#5b21b6]"
              >
                <Send className="size-3.5" />
                Send
              </button>
            </form>
          </section>
        )}
      </div>
    </div>
  );
}
