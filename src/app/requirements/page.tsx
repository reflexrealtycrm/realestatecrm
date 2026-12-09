import { redirect } from "next/navigation";

// Requirements were moved into Leads; old links and bookmarks land there.
export default function RequirementsPage() {
  redirect("/leads");
}
