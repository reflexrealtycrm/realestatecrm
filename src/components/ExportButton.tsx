"use client";

import { useState } from "react";
import { Download } from "lucide-react";

/**
 * Downloads a CSV from an API list endpoint (`format=csv`) with the page's current filters.
 * Exports are manager-only on the server; the button is hidden for other staff.
 */
export function ExportButton({ url, params, label = "Export" }: { url: string; params: Record<string, string | number>; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function download() {
    setBusy(true);
    setError("");
    try {
      const qs = new URLSearchParams(Object.entries({ ...params, format: "csv" }).filter(([, v]) => v !== "").map(([k, v]) => [k, String(v)]));
      const response = await fetch(`${url}?${qs}`, { cache: "no-store" });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error ?? `Export failed (${response.status}).`);
      }
      const name = /filename="([^"]+)"/.exec(response.headers.get("Content-Disposition") ?? "")?.[1] ?? "export.csv";
      const href = URL.createObjectURL(await response.blob());
      const a = document.createElement("a");
      a.href = href;
      a.download = name;
      a.click();
      URL.revokeObjectURL(href);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex items-center gap-2">
      {error && <span role="alert" className="text-[12px] text-red-600">{error}</span>}
      <button
        type="button"
        onClick={download}
        disabled={busy}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-700 shadow-xs hover:bg-slate-50 disabled:opacity-60"
      >
        <Download className="size-4" aria-hidden />
        {busy ? "Exporting…" : label}
      </button>
    </span>
  );
}
