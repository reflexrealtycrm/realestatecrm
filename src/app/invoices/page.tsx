"use client";

import { useState } from "react";
import Link from "next/link";
import { FileSpreadsheet, Plus } from "lucide-react";
import { useCrmCollection } from "@/components/crm-storage";
import { useLeadsStore } from "@/components/LeadsProvider";
import { Topbar } from "@/components/Topbar";
import { formatDate, formatINR } from "@/lib/format";

type InvoiceStatus = "Paid" | "Pending" | "Draft";

type InvoiceItem = {
  id: string;
  invoiceNo: string;
  leadId: string;
  client: string;
  project: string;
  unit: string;
  description: string;
  amount: number;
  date: string;
  status: InvoiceStatus;
};

const SEED_INVOICES: InvoiceItem[] = [
  {
    id: "inv-1",
    invoiceNo: "INV-2026-104",
    leadId: "ER-1081",
    client: "Onkar Raja",
    project: "Lakeview Heights, Powai",
    unit: "Unit 1803 · 3BHK",
    description: "Booking Token & Allotment Receipt",
    amount: 500000,
    date: "2026-12-01",
    status: "Paid",
  },
  {
    id: "inv-2",
    invoiceNo: "INV-2026-103",
    leadId: "ER-1082",
    client: "Shamik Vaidya",
    project: "Green Valley Residency, Thane",
    unit: "Tower A · 1201",
    description: "Pre-booking Token Advance",
    amount: 200000,
    date: "2026-12-02",
    status: "Pending",
  },
  {
    id: "inv-3",
    invoiceNo: "INV-2026-102",
    leadId: "ER-1098",
    client: "Nayantara Saxe",
    project: "Spice Hills Wellness Retreat",
    unit: "Tower B · 1104",
    description: "Expression of Interest (EOI) Hold",
    amount: 100000,
    date: "2026-12-03",
    status: "Draft",
  },
];

export default function InvoicesPage() {
  const { leads } = useLeadsStore();
  const [invoices, setInvoices] = useCrmCollection<InvoiceItem>("invoices", SEED_INVOICES);
  const [leadId, setLeadId] = useState(leads[0]?.id ?? "");
  const [unit, setUnit] = useState("Tower A · 904");
  const [description, setDescription] = useState("Booking Token Amount");
  const [amount, setAmount] = useState("250000");
  const [statusFilter, setStatusFilter] = useState<string>("All");

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const lead = leads.find((l) => l.id === leadId);
    const numAmount = Number(amount) || 0;
    if (!lead || numAmount <= 0) return;

    setInvoices((prev) => [
      {
        id: `inv-${Date.now()}`,
        invoiceNo: `INV-2026-${105 + prev.length}`,
        leadId: lead.id,
        client: lead.name,
        project: lead.projectsInterestedIn,
        unit: unit.trim() || lead.requirementType,
        description: description.trim() || "Booking Token",
        amount: numAmount,
        date: "2026-12-03",
        status: "Pending",
      },
      ...prev,
    ]);
  }

  function cycleStatus(id: string) {
    const order: InvoiceStatus[] = ["Draft", "Pending", "Paid"];
    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.id !== id) return inv;
        const next = order[(order.indexOf(inv.status) + 1) % order.length];
        return { ...inv, status: next };
      }),
    );
  }

  const visible = invoices.filter(
    (inv) => statusFilter === "All" || inv.status === statusFilter,
  );
  const paidTotal = invoices
    .filter((i) => i.status === "Paid")
    .reduce((s, i) => s + i.amount, 0);

  return (
    <div className="flex min-h-screen flex-col">
      <Topbar title="Invoices" breadcrumb="Overview /" />

      <div className="space-y-4 p-4 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[17px] font-semibold text-zinc-900">
              Booking &amp; Token Invoices ({visible.length})
            </h2>
            <p className="text-[12px] text-zinc-500">
              Collected paid tokens: <strong className="text-emerald-700">{formatINR(paidTotal)}</strong>
            </p>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-xs text-zinc-700"
          >
            <option value="All">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
            <option value="Draft">Draft</option>
          </select>
        </div>

        {/* Create Invoice Bar */}
        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 gap-2.5 rounded-xl border border-[#e5e7eb] bg-white p-4 md:grid-cols-12"
        >
          <select
            aria-label="Select buyer lead"
            value={leadId}
            onChange={(e) => setLeadId(e.target.value)}
            className="rounded-md border border-[#e5e7eb] px-2.5 py-1.5 text-xs md:col-span-3"
          >
            {leads.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name} — {l.projectsInterestedIn.split(",")[0]}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="Unit / Tower"
            className="rounded-md border border-[#e5e7eb] px-2.5 py-1.5 text-xs md:col-span-2"
          />

          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Invoice description"
            className="rounded-md border border-[#e5e7eb] px-2.5 py-1.5 text-xs md:col-span-3"
          />

          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount (INR)"
            className="rounded-md border border-[#e5e7eb] px-2.5 py-1.5 text-xs md:col-span-2"
          />

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#6d28d9] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#5b21b6] md:col-span-2"
          >
            <Plus className="size-3.5" />
            New Invoice
          </button>
        </form>

        {/* Invoices Table */}
        <div className="overflow-x-auto rounded-xl border border-[#e5e7eb] bg-white">
          <table className="w-full min-w-[780px] text-left text-[12px]">
            <thead className="border-b border-[#e5e7eb] bg-[#f8f9fb] text-[11px] font-medium text-zinc-500">
              <tr>
                <th className="px-4 py-2.5">Invoice #</th>
                <th className="px-3 py-2.5">Buyer</th>
                <th className="px-3 py-2.5">Project &amp; Unit</th>
                <th className="px-3 py-2.5">Description</th>
                <th className="px-3 py-2.5">Date</th>
                <th className="px-3 py-2.5 text-right">Amount</th>
                <th className="px-4 py-2.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef0f3]">
              {visible.map((inv) => (
                <tr key={inv.id} className="hover:bg-[#f8f9fb]">
                  <td className="px-4 py-2.5 font-semibold text-zinc-900">
                    <span className="inline-flex items-center gap-1.5">
                      <FileSpreadsheet className="size-3.5 text-[#6d28d9]" />
                      {inv.invoiceNo}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <Link
                      href={`/leads?leadId=${encodeURIComponent(inv.leadId)}`}
                      className="font-medium text-[#5b21b6] hover:underline"
                    >
                      {inv.client}
                    </Link>
                  </td>
                  <td className="px-3 py-2.5 text-zinc-700">
                    {inv.project} · <span className="text-zinc-500">{inv.unit}</span>
                  </td>
                  <td className="px-3 py-2.5 text-zinc-600">{inv.description}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-zinc-500">
                    {formatDate(inv.date)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold text-zinc-900">
                    {formatINR(inv.amount)}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => cycleStatus(inv.id)}
                      title="Click to cycle status"
                      className={`rounded-md px-2.5 py-0.5 text-[11px] font-semibold ${
                        inv.status === "Paid"
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                          : inv.status === "Pending"
                            ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                            : "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200"
                      }`}
                    >
                      {inv.status}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
