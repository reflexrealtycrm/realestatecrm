import { Plus } from "lucide-react";
import { documents } from "@/lib/data";
import { Card, iconCircleClass } from "./Card";

/** A tiny tilted "paper" with fake text lines. */
function Paper({ label, className }: { label: string; className: string }) {
  return (
    <div className={`absolute h-16 w-14 rounded-md bg-white p-1.5 shadow-[0_6px_14px_-6px_rgba(0,0,0,0.25)] ${className}`}>
      <p className="text-right text-[4px] font-semibold uppercase tracking-widest text-zinc-500">{label}</p>
      <div className="mt-1.5 space-y-1">
        {[80, 55, 70, 40, 60].map((w, i) => (
          <span key={i} className="block h-[2px] rounded bg-zinc-200" style={{ width: `${w}%` }} />
        ))}
      </div>
    </div>
  );
}

export function UploadCard({ className = "" }: { className?: string }) {
  return (
    <Card className={`flex flex-col p-4 ${className}`}>
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-[13px] leading-snug text-zinc-800">
          Upload
          <br />
          documents
        </h2>
        <span className={iconCircleClass} title="Uploads are coming soon">
          <Plus className="size-4" strokeWidth={1.5} aria-hidden />
        </span>
      </div>

      <div className="relative mx-auto mt-3 h-[72px] w-28" aria-hidden>
        <Paper label={documents.latest[1]} className="left-1 top-2 -rotate-12" />
        <Paper label={documents.latest[0]} className="right-1 top-0 rotate-6" />
      </div>

      <div className="mt-auto rounded-[18px] bg-white px-3 py-2.5 shadow-[0_6px_16px_-10px_rgba(0,0,0,0.2)]">
        <p className="text-[12px] text-zinc-800">Existing documents</p>
        <p className="text-[11px] text-zinc-400">{documents.count} files</p>
      </div>
    </Card>
  );
}
