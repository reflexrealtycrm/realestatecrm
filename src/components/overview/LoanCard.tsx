import { KeyRound } from "lucide-react";
import { loanApproval } from "@/lib/data";
import { Card } from "./Card";

export function LoanCard({ className = "" }: { className?: string }) {
  const { client, bank, project, minDays, maxDays, progress } = loanApproval;

  return (
    <Card className={`flex gap-4 p-5 ${className}`}>
      <div className="flex min-w-0 flex-1 flex-col">
        <h2 className="text-[13px] text-zinc-800">Loan approval is pending</h2>
        <p className="mt-0.5 truncate text-[11px] text-zinc-400">
          {client} · {bank}
        </p>

        <p className="mt-auto flex items-start gap-1 pt-6">
          <span className="text-[30px] leading-none tracking-[-0.03em] text-zinc-800">
            {minDays}–{maxDays}
          </span>
          <span className="text-[10px] text-zinc-400">Days</span>
        </p>

        {/* progress track with lime marker */}
        <div className="relative mt-4 h-3" role="img" aria-label={`About ${Math.round(progress * 100)}% done`}>
          <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-zinc-300" />
          <span
            className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#d9f536] shadow-[0_0_10px_rgba(217,245,54,0.9)]"
            style={{ left: `${progress * 100}%` }}
          />
          <span className="absolute right-6 top-1/2 size-2 -translate-y-1/2 rounded-full bg-zinc-300" />
          <span className="absolute right-2 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-zinc-200" />
        </div>

        <p className="mt-4 text-[10px] leading-relaxed text-zinc-400">
          Usually takes {minDays}–{maxDays} days. We&apos;ll flag it when the bank responds · {project}
        </p>
      </div>

      {/* white "well" holding a key, echoing the product shot in the design */}
      <div className="hidden w-24 shrink-0 place-items-center rounded-[40px] bg-white shadow-[inset_0_2px_10px_rgba(0,0,0,0.06)] sm:grid">
        <span className="grid size-12 place-items-center rounded-full bg-gradient-to-b from-orange-400 to-orange-600 text-white shadow-[0_10px_20px_-8px_rgba(234,88,12,0.7)]">
          <KeyRound className="size-5" strokeWidth={1.5} aria-hidden />
        </span>
      </div>
    </Card>
  );
}
