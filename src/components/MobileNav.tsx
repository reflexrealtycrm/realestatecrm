import Link from "next/link";
import { Logo } from "./Sidebar";

/** Logo + page links for small screens, where the sidebar is hidden. */
export function MobileNav({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center justify-between ${className}`}>
      <Logo />
      <nav aria-label="Main menu" className="flex gap-4 text-sm font-medium text-slate-600">
        <Link href="/" className="hover:text-slate-900">Dashboard</Link>
        <Link href="/leads" className="hover:text-slate-900">Leads</Link>
      </nav>
    </div>
  );
}
