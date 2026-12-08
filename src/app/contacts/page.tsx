import type { Metadata } from "next";
import { Topbar } from "@/components/Topbar";
import { ContactsView } from "@/components/contacts/ContactsView";

export const metadata: Metadata = {
  title: "Contacts — Reflex Realty (PropDesk)",
};

export default function ContactsPage() {
  return (
    <div className="flex flex-1 flex-col">
      <Topbar title="Contacts" breadcrumb="Pipelines /" />
      <ContactsView />
    </div>
  );
}
