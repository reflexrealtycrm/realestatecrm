import type { Metadata } from "next";
import { Topbar } from "@/components/Topbar";
import { ContactsView } from "@/components/contacts/ContactsView";

export const metadata: Metadata = {
  title: "Contacts — Reflex Realty (PropDesk)",
};

export default function ContactsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Topbar title="Contacts" breadcrumb="Pipelines /" />
      <ContactsView />
    </div>
  );
}
