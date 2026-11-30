import Link from "next/link";

/** Soft off-white card with large smooth corners and a barely-there shadow. */
export function Card({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return (
    <section
      className={`rounded-[26px] bg-[#f7f7f8] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_18px_40px_-24px_rgba(0,0,0,0.18)] ${className}`}
    >
      {children}
    </section>
  );
}

export function SectionHeader({
  title,
  subtitle,
  href,
}: {
  title: string;
  subtitle: string;
  href?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <h2 className="text-[20px] tracking-[-0.02em] text-zinc-900">{title}</h2>
        <p className="mt-0.5 text-[12px] text-zinc-400">{subtitle}</p>
      </div>
      {href && (
        <Link
          href={href}
          className="shrink-0 rounded-full bg-white px-3.5 py-1.5 text-[11px] text-zinc-700 shadow-[0_4px_12px_-6px_rgba(0,0,0,0.2)] transition-colors hover:bg-zinc-50"
        >
          See all
        </Link>
      )}
    </div>
  );
}

/** Small white circle used for "+" and similar icon slots. */
export const iconCircleClass =
  "grid size-8 shrink-0 place-items-center rounded-full bg-white text-zinc-700 shadow-[0_4px_12px_-6px_rgba(0,0,0,0.25)]";
