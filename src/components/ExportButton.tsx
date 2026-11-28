"use client";

import { Upload } from "lucide-react";
import { leads } from "@/lib/data";

const COLUMNS = ["id", "date", "client", "phone", "project", "property", "source", "status", "budget", "agent"] as const;

function toCsv(): string {
  const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = leads.map((lead) => COLUMNS.map((c) => escape(lead[c])).join(","));
  return [COLUMNS.join(","), ...rows].join("\n");
}

/** Downloads all leads as a CSV file. */
export function ExportButton() {
  function handleExport() {
    const url = URL.createObjectURL(new Blob([toCsv()], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "propdesk-leads.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={handleExport}
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
    >
      <Upload className="size-4" aria-hidden />
      Export
    </button>
  );
}
