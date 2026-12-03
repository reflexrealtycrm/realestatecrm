"use client";

import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";
import { useLeadsStore } from "@/components/LeadsProvider";
import { StageBadge } from "@/components/StatusBadge";
import { Topbar } from "@/components/Topbar";

export default function TasksPage() {
  const { leads, toggleTask } = useLeadsStore();

  const tasks = leads
    .flatMap((lead) =>
      lead.tasks.map((task) => ({
        ...task,
        leadId: lead.id,
        leadName: lead.name,
        leadStage: lead.stage,
        project: lead.projectsInterestedIn,
      })),
    )
    .sort((a, b) => Number(a.completed) - Number(b.completed));

  return (
    <div className="flex min-h-screen flex-col">
      <Topbar title="Tasks" breadcrumb="Overview /" />

      <div className="space-y-4 p-4 lg:p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[17px] font-semibold text-zinc-900">
              Follow-up Tasks ({tasks.filter((t) => !t.completed).length} open)
            </h2>
            <p className="text-[12px] text-zinc-500">
              Click any task to mark complete or open the associated lead.
            </p>
          </div>
          <Link
            href="/leads"
            className="rounded-md bg-[#6d28d9] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#5b21b6]"
          >
            Go to Leads
          </Link>
        </div>

        <div className="divide-y divide-[#eef0f3] rounded-lg border border-[#e5e7eb] bg-white">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[12.5px]"
            >
              <button
                type="button"
                onClick={() => toggleTask(task.leadId, task.id)}
                className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
              >
                {task.completed ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                ) : (
                  <Circle className="mt-0.5 size-4 shrink-0 text-zinc-400" />
                )}
                <div className="min-w-0">
                  <p
                    className={`font-medium ${
                      task.completed
                        ? "text-zinc-400 line-through"
                        : "text-zinc-900"
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-zinc-500">
                    Due {task.dueDate} · Assignee: {task.assignee} · {task.project}
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-2.5">
                <StageBadge stage={task.leadStage} />
                <Link
                  href={`/leads?leadId=${encodeURIComponent(task.leadId)}`}
                  className="rounded border border-[#e5e7eb] px-2.5 py-1 text-[11px] font-medium text-[#5b21b6] hover:bg-[#f5f3ff]"
                >
                  {task.leadName}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
