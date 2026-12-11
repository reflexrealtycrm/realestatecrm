"use client";

import { useEffect, useMemo, useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import { useLeadsStore } from "@/components/LeadsProvider";
import { Topbar } from "@/components/Topbar";
import { BIN_TYPES, BIN_TYPE_LABELS, type BinItem, type BinType } from "@/lib/recycle-bin";
import { ManagersOnly, SettingsTabs } from "../SettingsTabs";

async function readError(response: Response) {
  const body = (await response.json().catch(() => null)) as { error?: string } | null;
  return body?.error ?? `Something went wrong (error ${response.status}).`;
}

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });

export default function RecycleBinPage() {
  const { isManager } = useLeadsStore();
  if (!isManager) {
    return (
      <div className="flex flex-1 flex-col">
        <Topbar title="Recycle Bin" breadcrumb="Settings /" />
        <SettingsTabs />
        <ManagersOnly />
      </div>
    );
  }
  return <RecycleBinContent />;
}

function RecycleBinContent() {
  const [items, setItems] = useState<BinItem[] | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState<BinType | "all">("all");
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/recycle-bin", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(await readError(response));
        return ((await response.json()) as { items: BinItem[] }).items;
      })
      .then((list) => { if (!cancelled) setItems(list); })
      .catch((e: unknown) => { if (!cancelled) setError(e instanceof Error ? e.message : "Could not load the Recycle Bin."); });
    return () => { cancelled = true; };
  }, []);

  const shown = useMemo(
    () => (items ?? []).filter((item) => filter === "all" || item.type === filter),
    [items, filter],
  );

  async function restore(item: BinItem) {
    setBusyId(`${item.type}:${item.id}`);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/recycle-bin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: item.type, id: item.id }),
      });
      if (!response.ok) throw new Error(await readError(response));
      setItems((prev) => (prev ?? []).filter((i) => !(i.type === item.type && i.id === item.id)));
      if (item.type === "lead") {
        // Leads are loaded once per page visit; reload so the restored lead appears and saves don't clash.
        setNotice(`Restored "${item.name}". Reloading…`);
        window.location.reload();
      } else {
        setNotice(`Restored "${item.name}".`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not restore.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="flex flex-1 flex-col">
      <Topbar title="Recycle Bin" breadcrumb="Settings /" />
      <SettingsTabs />
      <div className="mx-auto w-full max-w-[1100px] space-y-4 p-4 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-slate-500">Deleted leads, properties, contacts and requirements. Restore puts them back where they were.</p>
          <div role="group" aria-label="Filter by type" className="flex gap-1">
            {(["all", ...BIN_TYPES] as const).map((type) => (
              <button
                key={type}
                type="button"
                aria-pressed={filter === type}
                onClick={() => setFilter(type)}
                className={`rounded-lg px-3 py-1.5 text-[12px] font-medium ${
                  filter === type ? "bg-slate-950 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {type === "all" ? "All" : `${BIN_TYPE_LABELS[type]}s`}
              </button>
            ))}
          </div>
        </div>

        {error && <p role="alert" className="rounded-lg border border-slate-300 bg-slate-50 p-3 text-[13px] font-medium text-slate-900">{error}</p>}
        {notice && <p role="status" className="rounded-lg border border-slate-200 bg-white p-3 text-[13px] text-slate-700">{notice}</p>}
        {!items && !error && <div className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white" />}

        {items && (
          <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            {shown.length === 0 ? (
              <div className="flex flex-col items-center gap-2 p-10 text-center text-[13px] text-slate-500">
                <Trash2 className="size-6 text-slate-300" aria-hidden />
                The Recycle Bin is empty.
              </div>
            ) : (
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-slate-200 text-[11.5px] uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Deleted by</th>
                    <th className="px-4 py-3 font-medium">Deleted on</th>
                    <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {shown.map((item) => {
                    const key = `${item.type}:${item.id}`;
                    return (
                      <tr key={key}>
                        <td className="px-4 py-3"><span className="rounded-full border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700">{BIN_TYPE_LABELS[item.type]}</span></td>
                        <td className="px-4 py-3 font-medium text-slate-900">{item.name}</td>
                        <td className="px-4 py-3 text-slate-600">{item.deletedBy || "—"}</td>
                        <td className="px-4 py-3 text-slate-600">{dateFormat.format(new Date(item.deletedAt))}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            disabled={busyId !== ""}
                            onClick={() => restore(item)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-medium text-slate-900 hover:bg-slate-50 disabled:opacity-40"
                          >
                            <RotateCcw className="size-3.5" aria-hidden />
                            {busyId === key ? "Restoring…" : "Restore"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
