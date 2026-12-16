"use client";

import { FEATURED_PROJECTS, matchesProject } from "@/lib/projects";
import { TEAM_NAMES, type TeamName } from "@/lib/team";
import { getStaffTeams, subscribeCrm } from "@/components/crm-storage";
import { AssigneePicker } from "@/components/AssigneePicker";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { csvFileName, toCsv } from "@/lib/csv";
import {
  ArrowDownUp,
  ChevronDown,
  Columns3,
  Download,
  Filter,
  ListOrdered,
  MoreVertical,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Table2,
  X,
} from "lucide-react";
import { AddLeadModal } from "@/components/leads/AddLeadModal";
import { LeadDetailDrawer } from "@/components/leads/LeadDetailDrawer";
import { LeadKanbanBoard } from "@/components/leads/LeadKanbanBoard";
import { LeadsSerialView } from "@/components/leads/LeadsSerialView";
import { LeadsTableView } from "@/components/leads/LeadsTableView";
import { StageReasonModal } from "@/components/leads/StageReasonModal";
import { useLeadsStore } from "@/components/LeadsProvider";
import {
  BUDGET_RANGES,
  LEAD_SOURCES,
  LEAD_STAGES,
  type BudgetRange,
  type Lead,
  type LeadRecordStatus,
  type LeadSource,
  type LeadStage,
} from "@/lib/data";

type ViewMode = "kanban" | "serial" | "table";
type SavedView =
  | "Today's Work Leads"
  | "All Leads"
  | "Overdue Follow-ups"
  | "Site Visits"
  | "High Budget (1CR+)";
type SortField = "manual" | "updatedAt" | "createdAt" | "name" | "budgetAsc" | "budgetDesc";

export function LeadsView() {
  const params = useSearchParams();
  const linkedProject = FEATURED_PROJECTS.find((project) => project === params.get("project"));
  const [clearedProject, setClearedProject] = useState<string>();
  const projectFilter = linkedProject === clearedProject ? undefined : linkedProject;
  const [teamFilter, setTeamFilter] = useState<TeamName | "">("");
  const staffTeams = useSyncExternalStore(subscribeCrm, getStaffTeams, getStaffTeams);
  const initialQuery = params.get("q") ?? "";
  const initialLeadId = params.get("leadId");
  const initialFilter = params.get("filter");
  const initialStageParam = params.get("stage");

  const {
    leads,
    moveLeadStage,
    reorderLead,
    bulkMoveLeadStage,
    bulkUpdateOwner,
    updateLeadFields,
    addLead,
    resetDemoData,
    isDemo,
    isManager,
    owners,
    overdueLeadsCount,
    currentUser,
  } = useLeadsStore();

  const [viewMode, setViewMode] = useState<ViewMode>("kanban");
  const [savedView, setSavedView] = useState<SavedView>(
    initialQuery || initialFilter || initialStageParam || linkedProject
      ? "All Leads"
      : "Today's Work Leads",
  );
  const [statusFilter, setStatusFilter] = useState<LeadRecordStatus | "All">("All");
  const [ownerFilter, setOwnerFilter] = useState<string>("");
  const [sourceFilter, setSourceFilter] = useState<LeadSource | "All">("All");
  const [budgetFilter, setBudgetFilter] = useState<BudgetRange | "All">("All");
  const [stageFilter, setStageFilter] = useState<LeadStage | "All">(
    LEAD_STAGES.includes(initialStageParam as LeadStage)
      ? (initialStageParam as LeadStage)
      : "All",
  );
  const [todaysFollowUpOnly, setTodaysFollowUpOnly] = useState(false);
  const [overdueOnly, setOverdueOnly] = useState(initialFilter === "overdue");
  const [hasNotesOnly, setHasNotesOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortField>("manual");
  const [sortDesc, setSortDesc] = useState(true);
  const [query, setQuery] = useState(initialQuery);
  const [showFilters, setShowFilters] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(
    initialLeadId ?? null,
  );
  const [showAddModal, setShowAddModal] = useState(false);
  const [pendingMove, setPendingMove] = useState<{
    lead: Lead;
    toStage: LeadStage;
    targetIndex?: number;
  } | null>(null);

  const selectedLead = useMemo(
    () => leads.find((l) => l.id === selectedLeadId) ?? null,
    [leads, selectedLeadId],
  );

  const filteredLeads = useMemo(() => {
    const q = query.trim().toLowerCase();
    const teamOwners = teamFilter ? new Set(
      staffTeams.filter(({ team }) => team === teamFilter).map(({ name }) => name.trim().toLowerCase()),
    ) : null;
    const list = leads.filter((lead) => {
      if (projectFilter && !matchesProject(lead, projectFilter)) return false;
      if (teamOwners && !teamOwners.has(lead.owner.trim().toLowerCase())) return false;
      if (statusFilter !== "All" && lead.recordStatus !== statusFilter) {
        return false;
      }
      if (ownerFilter && !ownerFilter.split(", ").includes(lead.owner)) {
        return false;
      }
      if (sourceFilter !== "All" && lead.source !== sourceFilter) {
        return false;
      }
      if (budgetFilter !== "All" && lead.budgetRange !== budgetFilter) {
        return false;
      }
      if (stageFilter !== "All" && lead.stage !== stageFilter) {
        return false;
      }
      if (todaysFollowUpOnly && lead.followUpState !== "Today") {
        return false;
      }
      if (overdueOnly && lead.followUpState !== "Overdue") {
        return false;
      }
      if (hasNotesOnly && lead.notes.length === 0 && lead.extraInfo.length === 0) {
        return false;
      }

      if (savedView === "Overdue Follow-ups" && lead.followUpState !== "Overdue") {
        return false;
      }
      if (
        savedView === "Site Visits" &&
        !["Site Visit Scheduled", "Rescheduled", "Site Visit Completed"].includes(
          lead.stage,
        )
      ) {
        return false;
      }
      if (
        savedView === "High Budget (1CR+)" &&
        !["1CR-2CR", "2CR+"].includes(lead.budgetRange)
      ) {
        return false;
      }

      if (q) {
        const hay = [
          lead.id,
          lead.name,
          lead.phone,
          lead.email,
          lead.city,
          lead.projectsInterestedIn,
          lead.source,
          lead.owner,
          lead.stage,
          ...lead.notes.map((n) => n.content),
          ...lead.extraInfo.map((e) => `${e.label} ${e.value}`),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy !== "manual") {
      list.sort((a, b) => {
        if (sortBy === "budgetAsc" || sortBy === "budgetDesc") {
          const aBudget = Number.isFinite(a.budgetAmount) && a.budgetAmount > 0 ? a.budgetAmount : null;
          const bBudget = Number.isFinite(b.budgetAmount) && b.budgetAmount > 0 ? b.budgetAmount : null;
          if (aBudget === null || bBudget === null) return Number(aBudget === null) - Number(bBudget === null);
          return sortBy === "budgetAsc" ? aBudget - bBudget : bBudget - aBudget;
        }
        let cmp = 0;
        if (sortBy === "name") cmp = a.name.localeCompare(b.name);
        else if (sortBy === "createdAt")
          cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        else cmp = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
        return sortDesc ? -cmp : cmp;
      });
    }

    return list;
  }, [
    leads,
    projectFilter,
    teamFilter,
    staffTeams,
    statusFilter,
    ownerFilter,
    sourceFilter,
    budgetFilter,
    stageFilter,
    todaysFollowUpOnly,
    overdueOnly,
    hasNotesOnly,
    savedView,
    query,
    sortBy,
    sortDesc,
  ]);

  function exportCsv() {
    const csv = toCsv(
      ["ID", "Name", "Phone", "Email", "City", "Stage", "Status reason", "Status", "Source", "Sub source", "Owner",
        "Project", "Budget", "Timeline", "Contact code", "Notes count", "Created", "Updated"],
      filteredLeads.map((l) => [
        l.id, l.name, l.phone, l.email, l.city, l.stage, l.statusReason ?? "", l.recordStatus, l.source,
        l.subSource ?? "", l.owner, l.projectsInterestedIn, l.budgetRange, l.buyingTimeline, l.contactCode ?? "",
        l.notes.length, l.createdAt.slice(0, 10), l.updatedAt.slice(0, 10),
      ]),
    );
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = csvFileName("leads");
    a.click();
    URL.revokeObjectURL(url);
    setMoreMenuOpen(false);
  }


  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 py-3 lg:px-6">
      {/* Leads header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium text-zinc-400">Leads</p>
          <div className="flex items-center gap-2">
            <div className="relative inline-flex items-center">
              <select
                aria-label="Saved lead view"
                value={savedView}
                onChange={(e) => setSavedView(e.target.value as SavedView)}
                className="appearance-none bg-transparent pr-6 text-[17px] font-semibold tracking-tight text-zinc-900 focus:outline-none"
              >
                <option value="Today's Work Leads">Today&apos;s Work Leads</option>
                <option value="All Leads">All Leads</option>
                <option value="Overdue Follow-ups">Overdue Follow-ups</option>
                <option value="Site Visits">Site Visits</option>
                <option value="High Budget (1CR+)">High Budget (1CR+)</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-0 size-4 text-zinc-500" />
            </div>
            {projectFilter && (
              <button type="button" onClick={() => setClearedProject(projectFilter)}
                aria-label={`Clear project filter for ${projectFilter}`}
                className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-800">
                {projectFilter}<X className="size-3" aria-hidden />
              </button>
            )}
            <span className="rounded-full bg-zinc-200/70 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
              {filteredLeads.length}
            </span>
          </div>
        </div>

        {/* Right Controls: Refresh, Table/Board Switcher, Filter, + Add Leads, More */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setOwnerFilter("");
              setTeamFilter("");
              setClearedProject(linkedProject);
              setSourceFilter("All");
              setBudgetFilter("All");
              setStageFilter("All");
              setTodaysFollowUpOnly(false);
              setOverdueOnly(false);
              setHasNotesOnly(false);
            }}
            title="Reset active filters"
            className="grid size-8 place-items-center rounded-md border border-[#e5e7eb] bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
          >
            <RefreshCw className="size-3.5" />
          </button>

          {/* Serial / Table / Kanban Switcher */}
          <div
            role="group"
            aria-label="View mode"
            className="inline-flex rounded-md border border-[#e5e7eb] bg-white p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode("serial")}
              title="Serial Line-by-Line View (1, 2, 3...)"
              aria-pressed={viewMode === "serial"}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                viewMode === "serial"
                  ? "bg-[#ede9fe] text-[#5b21b6]"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              <ListOrdered className="size-3.5" />
              <span className="hidden sm:inline">Serial</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              title="Table View"
              aria-pressed={viewMode === "table"}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                viewMode === "table"
                  ? "bg-[#ede9fe] text-[#5b21b6]"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              <Table2 className="size-3.5" />
              <span className="hidden sm:inline">Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              title="Kanban Board View"
              aria-pressed={viewMode === "kanban"}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                viewMode === "kanban"
                  ? "bg-[#ede9fe] text-[#5b21b6]"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              <Columns3 className="size-3.5" />
              <span className="hidden sm:inline">Board</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            aria-controls="lead-filters"
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
              showFilters
                ? "border-[#6d28d9] bg-[#f5f3ff] text-[#5b21b6]"
                : "border-[#e5e7eb] bg-white text-zinc-700 hover:bg-zinc-50"
            }`}
          >
            <Filter className="size-3.5" />
            <span>Filter</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-red-600 px-3 py-1.5 text-[12px] font-medium text-white shadow-xs transition-colors hover:bg-red-700"
          >
            <Plus className="size-3.5" />
            <span>Add Leads</span>
          </button>

          {(isManager || isDemo) && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setMoreMenuOpen((v) => !v)}
              aria-label="More lead actions"
              className="grid size-8 place-items-center rounded-md border border-[#e5e7eb] bg-white text-zinc-600 hover:bg-zinc-50"
            >
              <MoreVertical className="size-4" />
            </button>

            {moreMenuOpen && (
              <div className="absolute right-0 top-9 z-30 w-44 rounded-lg border border-[#e5e7eb] bg-white py-1 shadow-lg">
                {isManager && (
                <button
                  type="button"
                  onClick={exportCsv}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-700 hover:bg-zinc-50"
                >
                  <Download className="size-3.5" />
                  Export CSV
                </button>
                )}
                {isDemo && (
                  <button
                    type="button"
                    onClick={() => {
                      resetDemoData();
                      setMoreMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-rose-600 hover:bg-rose-50"
                  >
                    <RotateCcw className="size-3.5" />
                    Reset Demo Data
                  </button>
                )}
              </div>
            )}
          </div>
          )}
        </div>
      </div>

      <div id="lead-filters" hidden={!showFilters} className="space-y-3">
        {/* Quick filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Pill */}
          <div
            className={`inline-flex items-center overflow-hidden rounded-md border text-[11.5px] font-medium ${
              statusFilter === "All"
                ? "border-[#e5e7eb] bg-white text-zinc-700"
                : "border-[#f59e0b]/40 bg-[#fef3c7] text-[#b45309]"
            }`}
          >
            <select
              aria-label="Record status filter"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as LeadRecordStatus | "All")
              }
              className="bg-transparent py-1 pl-2.5 pr-1 font-semibold focus:outline-none"
            >
              <option value="Open">Open</option>
              <option value="Won">Won</option>
              <option value="Lost">Lost</option>
              <option value="All">All Status</option>
            </select>
            {statusFilter !== "All" && (
              <button
                type="button"
                onClick={() => setStatusFilter("All")}
                aria-label="Clear status filter"
                className="px-1.5 py-1 hover:bg-[#fde68a]"
              >
                <X className="size-3" />
              </button>
            )}
          </div>

          {/* Owner Filter: sales staff only ever see their own leads */}
          {isManager && (
            <AssigneePicker value={ownerFilter} options={owners} onChange={setOwnerFilter} />
          )}

          <select aria-label="Filter leads by team" value={teamFilter}
            onChange={(e) => setTeamFilter(TEAM_NAMES.find((team) => team === e.target.value) ?? "")}
            className="rounded-md border border-[#e5e7eb] bg-white px-2 py-1 text-[11.5px] text-zinc-700">
            <option value="">All teams</option>
            {TEAM_NAMES.map((team) => <option key={team} value={team}>{team}</option>)}
          </select>

          {/* Sort Control (Updated At ↓) */}
          <div className="inline-flex items-center overflow-hidden rounded-md border border-[#e5e7eb] bg-white text-[11.5px] text-zinc-700">
            <select
              aria-label="Sort leads by"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortField)}
              className="bg-transparent py-1 pl-2.5 pr-1 font-medium focus:outline-none"
            >
              <option value="manual">Pipeline Order</option>
              <option value="updatedAt">Updated At</option>
              <option value="createdAt">Created At</option>
              <option value="name">Lead Name</option>
              <option value="budgetAsc">Budget: low to high</option>
              <option value="budgetDesc">Budget: high to low</option>
            </select>
            <button
              type="button"
              onClick={() => setSortDesc((v) => !v)}
              title="Toggle sort direction"
              disabled={sortBy === "manual" || sortBy === "budgetAsc" || sortBy === "budgetDesc"}
              className="border-l border-[#e5e7eb] px-2 py-1 hover:bg-zinc-50 disabled:opacity-40"
            >
              <ArrowDownUp className="size-3 text-zinc-500" />
            </button>
          </div>

          {/* Today's Follow Up */}
          <button
            type="button"
            onClick={() => setTodaysFollowUpOnly((v) => !v)}
            className={`rounded-md border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
              todaysFollowUpOnly
                ? "border-[#6d28d9] bg-[#ede9fe] text-[#5b21b6]"
                : "border-[#e5e7eb] bg-white text-zinc-700 hover:bg-zinc-50"
            }`}
          >
            Today&apos;s Follow Up
          </button>

          {/* Overdue Badge Filter */}
          <button
            type="button"
            onClick={() => setOverdueOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
              overdueOnly
                ? "border-rose-500 bg-rose-50 text-rose-700"
                : "border-[#e5e7eb] bg-white text-zinc-700 hover:bg-zinc-50"
            }`}
          >
            <span>Overdue</span>
            <span className="rounded bg-[#ef4444] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
              {overdueLeadsCount}
            </span>
          </button>

          {/* Quick Search Input */}
          <div className="relative ml-auto w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, phone, project, notes..."
              className="w-full rounded-md border border-[#e5e7eb] bg-white py-1 pl-8 pr-2.5 text-[11.5px] text-zinc-900 placeholder:text-zinc-400 focus:border-[#6d28d9] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-xs">
          <label className="flex items-center gap-1.5">
            <span className="text-zinc-500">Stage:</span>
            <select
              value={stageFilter}
              onChange={(e) =>
                setStageFilter(e.target.value as LeadStage | "All")
              }
              className="rounded border border-[#e5e7eb] bg-white px-2 py-1 text-zinc-800"
            >
              <option value="All">All Stages</option>
              {LEAD_STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-1.5">
            <span className="text-zinc-500">Source:</span>
            <select
              value={sourceFilter}
              onChange={(e) =>
                setSourceFilter(e.target.value as LeadSource | "All")
              }
              className="rounded border border-[#e5e7eb] bg-white px-2 py-1 text-zinc-800"
            >
              <option value="All">All Sources</option>
              {LEAD_SOURCES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-1.5">
            <span className="text-zinc-500">Budget:</span>
            <select
              value={budgetFilter}
              onChange={(e) =>
                setBudgetFilter(e.target.value as BudgetRange | "All")
              }
              className="rounded border border-[#e5e7eb] bg-white px-2 py-1 text-zinc-800"
            >
              <option value="All">All Budgets</option>
              {BUDGET_RANGES.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => setHasNotesOnly((v) => !v)}
            className={`rounded border px-2 py-1 text-[11.5px] font-medium transition-colors ${
              hasNotesOnly
                ? "border-[#6d28d9] bg-[#ede9fe] text-[#5b21b6]"
                : "border-[#e5e7eb] bg-white text-zinc-700 hover:bg-zinc-50"
            }`}
          >
            Has Notes / Extra Info
          </button>

          <button
            type="button"
            onClick={() => {
              setSourceFilter("All");
              setBudgetFilter("All");
              setStageFilter("All");
              setOwnerFilter("");
              setTeamFilter("");
              setClearedProject(linkedProject);
              setStatusFilter("All");
              setTodaysFollowUpOnly(false);
              setOverdueOnly(false);
              setHasNotesOnly(false);
              setQuery("");
            }}
            className="ml-auto text-[11.5px] font-medium text-[#6d28d9] hover:underline"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Kanban/Table + Right Lead Detail Drawer */}
      <div className="flex min-h-0 flex-1 flex-col gap-3 lg:flex-row">
        <div className="min-w-0 flex-1">
          {viewMode === "kanban" ? (
            <LeadKanbanBoard
              leads={filteredLeads}
              selectedLeadId={selectedLeadId}
              onSelectLead={(lead) => setSelectedLeadId(lead.id)}
              onReorderLead={(leadId, stage, targetIndex) => {
                setSortBy("manual");
                reorderLead(leadId, stage, targetIndex);
              }}
              onRequestStageMove={(lead, toStage, targetIndex) =>
                setPendingMove({ lead, toStage, targetIndex })
              }
            />
          ) : viewMode === "serial" ? (
            <LeadsSerialView
              leads={filteredLeads}
              selectedLeadId={selectedLeadId}
              onSelectLead={(lead) => setSelectedLeadId(lead.id)}
              onRequestStageMove={(lead, toStage) =>
                setPendingMove({ lead, toStage })
              }
            />
          ) : (
            <LeadsTableView
              leads={filteredLeads}
              selectedLeadId={selectedLeadId}
              compactSplit={selectedLead !== null}
              onSelectLead={(lead) => setSelectedLeadId(lead.id)}
              onUpdatePhone={(leadId, phone) =>
                updateLeadFields(
                  leadId,
                  { phone },
                  `${currentUser} updated Phone Number`,
                )
              }
              onBulkMoveStage={bulkMoveLeadStage}
              onBulkUpdateOwner={bulkUpdateOwner}
            />
          )}
        </div>

        {selectedLead && (
          <LeadDetailDrawer
            lead={selectedLead}
            onClose={() => setSelectedLeadId(null)}
            onRequestStageMove={(lead, toStage) =>
              setPendingMove({ lead, toStage })
            }
          />
        )}
      </div>

      {/* Drag & Drop / Stage Change Reasoning Modal */}
      {pendingMove && (
        <StageReasonModal
          lead={pendingMove.lead}
          toStage={pendingMove.toStage}
          onCancel={() => setPendingMove(null)}
          onConfirm={({ reason, extraInfo, nextFollowUp }) => {
            if (pendingMove.targetIndex !== undefined) {
              setSortBy("manual");
            }
            moveLeadStage({
              leadId: pendingMove.lead.id,
              toStage: pendingMove.toStage,
              reason,
              extraInfo,
              nextFollowUp,
              targetIndex: pendingMove.targetIndex,
            });
            setPendingMove(null);
          }}
        />
      )}

      {/* Add Leads Modal */}
      {showAddModal && (
        <AddLeadModal
          initialProject={projectFilter}
          onClose={() => setShowAddModal(false)}
          onCreate={(input) => {
            const created = addLead(input);
            setSelectedLeadId(created.id);
          }}
        />
      )}
    </div>
  );
}
