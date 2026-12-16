"use client";

import Link from "next/link";
import { Building2, ArrowRight } from "lucide-react";
import { useLeadsStore } from "@/components/LeadsProvider";
import { Topbar } from "@/components/Topbar";
import { FEATURED_PROJECTS, matchesProject } from "@/lib/projects";
import { formatINRShort } from "@/lib/format";

export default function ProjectsPage() {
  const { leads } = useLeadsStore();

  const stats = FEATURED_PROJECTS.map((project) => {
    const items = leads.filter((l) => matchesProject(l.projectsInterestedIn, project));
    return {
      project,
      total: items.length,
      open: items.filter((l) => l.recordStatus === "Open").length,
      siteVisits: items.filter((l) =>
        ["Site Visit Scheduled", "Site Visit Completed"].includes(l.stage),
      ).length,
      booked: items.filter((l) => l.stage === "Booked").length,
      pipelineValue: items.reduce((sum, l) => sum + l.budgetAmount, 0),
    };
  });

  return (
    <div className="flex flex-1 flex-col">
      <Topbar title="Projects" breadcrumb="Applications /" />

      <div className="space-y-4 p-4 lg:p-6">
        <div>
          <h2 className="text-[17px] font-semibold text-zinc-900">
            Real Estate Projects
          </h2>
          <p className="text-[12px] text-zinc-500">
            Live lead volume, site visits, and pipeline value across active residential & commercial developments.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {stats.map((s) => (
            <article
              key={s.project}
              className="flex flex-col justify-between rounded-xl border border-[#e5e7eb] bg-white p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-9 place-items-center rounded-lg bg-[#ede9fe] text-[#6d28d9]">
                      <Building2 className="size-4.5" />
                    </span>
                    <div>
                      <h3 className="text-[14px] font-semibold text-zinc-900">
                        {s.project}
                      </h3>
                      <p className="text-[11px] text-zinc-500">
                        {s.total} total enquiries
                      </p>
                    </div>
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-[#f8f9fb] p-2.5 text-center text-[11px]">
                  <div>
                    <dt className="text-zinc-500">Open</dt>
                    <dd className="mt-0.5 text-[15px] font-bold text-zinc-900">
                      {s.open}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Site Visits</dt>
                    <dd className="mt-0.5 text-[15px] font-bold text-zinc-900">
                      {s.siteVisits}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Booked</dt>
                    <dd className="mt-0.5 text-[15px] font-bold text-emerald-700">
                      {s.booked}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3 text-[12px]">
                <span className="text-zinc-500">
                  Pipeline:{" "}
                  <strong className="text-zinc-900">
                    {formatINRShort(s.pipelineValue)}
                  </strong>
                </span>
                <Link
                  href={`/leads?project=${encodeURIComponent(s.project)}`}
                  className="inline-flex items-center gap-1 font-medium text-[#6d28d9] hover:underline"
                >
                  View Leads <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
