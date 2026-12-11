import { Suspense } from "react";
import { Topbar } from "@/components/Topbar";
import { CalendarView } from "@/components/calendar/CalendarView";

export default function CalendarPage() {
  return (
    <div className="flex flex-1 flex-col">
      <Topbar title="Calendar" breadcrumb="Overview /" />
      {/* CalendarView reads ?date= and ?view= from the URL. */}
      <Suspense fallback={null}>
        <CalendarView />
      </Suspense>
    </div>
  );
}
