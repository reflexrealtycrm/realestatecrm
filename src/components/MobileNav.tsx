"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./Sidebar";

const mobileLinks = [
  { label: "Dashboard", href: "/" },
  { label: "Leads", href: "/leads" },
  { label: "Contacts", href: "/contacts" },
  { label: "Requirements", href: "/requirements" },
  { label: "Site Visits", href: "/site-visits" },
  { label: "Calls", href: "/calls" },
  { label: "Inbox", href: "/inbox" },
  { label: "Invoices", href: "/invoices" },
  { label: "Properties", href: "/properties" },
  { label: "Reports", href: "/reports" },
  { label: "Notes", href: "/notes" },
  { label: "Tasks", href: "/tasks" },
  { label: "Integrations", href: "/settings/integrations" },
];

export function MobileNav({ className = "" }: { className?: string }) {
  const pathname = usePathname();
  return (
    <div className={`flex flex-wrap items-center justify-between gap-2 ${className}`}>
      <Link href="/">
        <Logo />
      </Link>
      <nav aria-label="Main menu" className="flex flex-wrap items-center gap-1.5 text-xs font-medium">
        {mobileLinks.map((item) => {
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                active
                  ? "bg-[#ede9fe] text-[#5b21b6]"
                  : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
