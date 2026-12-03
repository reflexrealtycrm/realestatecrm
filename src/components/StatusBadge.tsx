import {
  STAGE_META,
  type LeadRecordStatus,
  type LeadStage,
} from "@/lib/data";

export function StageBadge({ stage }: { stage: LeadStage }) {
  const meta = STAGE_META[stage];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium ${meta.pillBg} ${meta.pillText}`}
    >
      <span className={`size-1.5 rounded-full ${meta.dotColor}`} aria-hidden />
      {stage}
    </span>
  );
}

const recordStyles: Record<LeadRecordStatus, string> = {
  Open: "bg-[#fef3c7] text-[#b45309] border-[#fde68a]",
  Won: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Lost: "bg-rose-50 text-rose-700 border-rose-200",
};

export function RecordStatusBadge({ status }: { status: LeadRecordStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${recordStyles[status]}`}
    >
      {status}
    </span>
  );
}
