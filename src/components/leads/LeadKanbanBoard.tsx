"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Layers,
  Mail,
  Phone,
  Plus,
  StickyNote,
} from "lucide-react";
import { LEAD_STAGES, STAGE_META, type Lead, type LeadStage } from "@/lib/data";
import { getInitials } from "@/lib/format";

type Props = {
  leads: Lead[];
  selectedLeadId: string | null;
  onSelectLead: (lead: Lead) => void;
  onReorderLead: (leadId: string, stage: LeadStage, targetIndex: number) => void;
  onRequestStageMove: (lead: Lead, toStage: LeadStage, targetIndex?: number) => void;
};

type DragSession = {
  lead: Lead;
  startX: number;
  startY: number;
  clientX: number;
  clientY: number;
  offsetX: number;
  offsetY: number;
  width: number;
  active: boolean;
};

type DropTarget = {
  stage: LeadStage;
  index: number;
};

const AVATAR_TONES = [
  "bg-emerald-600",
  "bg-sky-600",
  "bg-violet-600",
  "bg-amber-600",
  "bg-rose-600",
  "bg-teal-600",
];

function ownerColor(name: string): string {
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return AVATAR_TONES[sum % AVATAR_TONES.length];
}

export function LeadKanbanBoard({
  leads,
  selectedLeadId,
  onSelectLead,
  onReorderLead,
  onRequestStageMove,
}: Props) {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [drag, setDrag] = useState<DragSession | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);

  const [scrollPos, setScrollPos] = useState(0);
  const [maxScroll, setMaxScroll] = useState(0);

  const dragRef = useRef<DragSession | null>(null);
  const dropRef = useRef<DropTarget | null>(null);

  const grouped = LEAD_STAGES.reduce<Record<LeadStage, Lead[]>>(
    (acc, stage) => {
      acc[stage] = leads.filter((l) => l.stage === stage);
      return acc;
    },
    {} as Record<LeadStage, Lead[]>,
  );

  const callbacksRef = useRef({
    onSelectLead,
    onReorderLead,
    onRequestStageMove,
  });

  useEffect(() => {
    callbacksRef.current = {
      onSelectLead,
      onReorderLead,
      onRequestStageMove,
    };
  }, [onSelectLead, onReorderLead, onRequestStageMove]);

  const syncScrollMetrics = useCallback(() => {
    const el = boardRef.current;
    if (!el) return;
    const max = Math.max(0, el.scrollWidth - el.clientWidth);
    setMaxScroll(max);
    setScrollPos(Math.min(el.scrollLeft, max));
  }, []);

  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const raf = requestAnimationFrame(syncScrollMetrics);
    const observer = new ResizeObserver(syncScrollMetrics);
    observer.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [syncScrollMetrics, leads.length]);

  function handleSlideChange(val: number) {
    const el = boardRef.current;
    if (!el) return;
    el.scrollLeft = val;
    setScrollPos(val);
  }

  function stepScroll(delta: number) {
    const el = boardRef.current;
    if (!el) return;
    el.scrollBy({ left: delta, behavior: "smooth" });
  }

  function jumpToStage(stageIndex: number) {
    const el = boardRef.current;
    if (!el) return;
    const colWidth = 284;
    el.scrollTo({ left: stageIndex * colWidth, behavior: "smooth" });
  }

  function computeDropTarget(
    clientX: number,
    clientY: number,
    draggedId: string,
  ): DropTarget | null {
    const board = boardRef.current;
    if (!board) return null;

    const colEls = Array.from(
      board.querySelectorAll<HTMLElement>("[data-kanban-stage]"),
    );
    if (colEls.length === 0) return null;

    let matchedCol: HTMLElement | null = null;
    let bestDist = Infinity;
    for (const col of colEls) {
      const rect = col.getBoundingClientRect();
      if (clientX >= rect.left && clientX <= rect.right) {
        matchedCol = col;
        break;
      }
      const dist =
        clientX < rect.left ? rect.left - clientX : clientX - rect.right;
      if (dist < bestDist) {
        bestDist = dist;
        matchedCol = col;
      }
    }

    if (!matchedCol) return null;
    const stage = matchedCol.dataset.kanbanStage as LeadStage;
    const cardEls = Array.from(
      matchedCol.querySelectorAll<HTMLElement>("[data-kanban-card]"),
    ).filter((el) => el.dataset.kanbanCard !== draggedId);

    let index = cardEls.length;
    for (let i = 0; i < cardEls.length; i++) {
      const rect = cardEls[i].getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      if (clientY < midY) {
        index = i;
        break;
      }
    }

    return { stage, index };
  }

  const isDragSessionOpen = drag !== null;

  useEffect(() => {
    if (!isDragSessionOpen) return;

    let rafId = 0;

    function autoScroll(clientX: number) {
      const board = boardRef.current;
      if (!board) return;
      const rect = board.getBoundingClientRect();
      const edge = 70;
      if (clientX < rect.left + edge) {
        board.scrollLeft -= 12;
      } else if (clientX > rect.right - edge) {
        board.scrollLeft += 12;
      }
    }

    function onPointerMove(e: PointerEvent) {
      const current = dragRef.current;
      if (!current) return;

      const dx = e.clientX - current.startX;
      const dy = e.clientY - current.startY;
      const isNowActive = current.active || Math.hypot(dx, dy) > 6;

      const nextSession: DragSession = {
        ...current,
        clientX: e.clientX,
        clientY: e.clientY,
        active: isNowActive,
      };
      dragRef.current = nextSession;
      setDrag(nextSession);

      if (isNowActive) {
        const nextDrop = computeDropTarget(
          e.clientX,
          e.clientY,
          current.lead.id,
        );
        dropRef.current = nextDrop;
        setDropTarget(nextDrop);
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => autoScroll(e.clientX));
      }
    }

    function onPointerUp() {
      cancelAnimationFrame(rafId);
      const current = dragRef.current;
      const target = dropRef.current;

      dragRef.current = null;
      dropRef.current = null;
      setDrag(null);
      setDropTarget(null);

      if (!current) return;
      if (!current.active) {
        callbacksRef.current.onSelectLead(current.lead);
        return;
      }

      if (!target) return;
      if (target.stage === current.lead.stage) {
        callbacksRef.current.onReorderLead(
          current.lead.id,
          target.stage,
          target.index,
        );
      } else {
        callbacksRef.current.onRequestStageMove(
          current.lead,
          target.stage,
          target.index,
        );
      }
    }

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [isDragSessionOpen]);

  function handleCardPointerDown(e: React.PointerEvent<HTMLElement>, lead: Lead) {
    if (e.button !== 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const session: DragSession = {
      lead,
      startX: e.clientX,
      startY: e.clientY,
      clientX: e.clientX,
      clientY: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      width: rect.width,
      active: false,
    };
    dragRef.current = session;
    setDrag(session);
  }

  const isActivelyDragging = Boolean(drag?.active);

  return (
    <div className="flex h-full flex-col gap-2">
      {/* Horizontal Slide Bar for Left <-> Right Navigation in Leads Panel */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#e5e7eb] bg-white px-3 py-2">
        <button
          type="button"
          onClick={() => stepScroll(-300)}
          disabled={scrollPos <= 0}
          aria-label="Slide left"
          title="Slide left"
          className="inline-flex items-center gap-0.5 rounded border border-[#e5e7eb] bg-[#f8f9fb] px-2 py-1 text-[11px] font-medium text-zinc-700 hover:bg-[#ede9fe] hover:text-[#5b21b6] disabled:opacity-40"
        >
          <ChevronLeft className="size-3.5" />
          <span className="hidden sm:inline">Left</span>
        </button>

        <div className="flex min-w-[140px] flex-1 items-center gap-2">
          <input
            type="range"
            aria-label="Slide leads pipeline left and right"
            min={0}
            max={Math.max(1, maxScroll)}
            value={Math.min(scrollPos, Math.max(1, maxScroll))}
            disabled={maxScroll <= 0}
            onChange={(e) => handleSlideChange(Number(e.target.value))}
            className="h-2 w-full cursor-pointer appearance-none rounded-full bg-zinc-200 accent-[#6d28d9] disabled:opacity-40"
          />
        </div>

        <button
          type="button"
          onClick={() => stepScroll(300)}
          disabled={maxScroll <= 0 || scrollPos >= maxScroll - 2}
          aria-label="Slide right"
          title="Slide right"
          className="inline-flex items-center gap-0.5 rounded border border-[#e5e7eb] bg-[#f8f9fb] px-2 py-1 text-[11px] font-medium text-zinc-700 hover:bg-[#ede9fe] hover:text-[#5b21b6] disabled:opacity-40"
        >
          <span className="hidden sm:inline">Right</span>
          <ChevronRight className="size-3.5" />
        </button>

        {/* Quick stage jump pills */}
        <div className="hidden items-center gap-1 border-l border-[#e5e7eb] pl-2 xl:flex">
          <button
            type="button"
            onClick={() => jumpToStage(0)}
            className="rounded px-1.5 py-0.5 text-[10.5px] font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          >
            Start
          </button>
          <button
            type="button"
            onClick={() => jumpToStage(3)}
            className="rounded px-1.5 py-0.5 text-[10.5px] font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          >
            Qualified
          </button>
          <button
            type="button"
            onClick={() => jumpToStage(4)}
            className="rounded px-1.5 py-0.5 text-[10.5px] font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          >
            Site Visit
          </button>
          <button
            type="button"
            onClick={() => jumpToStage(7)}
            className="rounded px-1.5 py-0.5 text-[10.5px] font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          >
            Booked / Lost
          </button>
        </div>
      </div>

      {/* Kanban Columns */}
      <div
        ref={boardRef}
        onScroll={syncScrollMetrics}
        className={`erino-scroll flex min-h-[540px] flex-1 gap-3 overflow-x-auto pb-3 ${
          isActivelyDragging ? "select-none" : ""
        }`}
      >
        {LEAD_STAGES.map((stage) => {
          const meta = STAGE_META[stage];
          const items = grouped[stage];
          const isStageTargeted =
            isActivelyDragging && dropTarget?.stage === stage;

          let nonDraggedCounter = 0;
          const totalNonDragged = items.filter(
            (l) => !(isActivelyDragging && l.id === drag?.lead.id),
          ).length;

          return (
            <section
              key={stage}
              data-kanban-stage={stage}
              aria-label={`${stage} column`}
              className={`flex w-[272px] shrink-0 flex-col rounded-lg border transition-colors ${
                isStageTargeted
                  ? "border-[#6d28d9] bg-[#f5f3ff]/80 ring-2 ring-[#6d28d9]/20"
                  : "border-[#e5e7eb] bg-[#f4f5f7]"
              }`}
            >
              {/* Stage Column Header */}
              <div
                className={`flex items-center justify-between rounded-t-[7px] border-b border-[#e5e7eb] border-t-[3px] px-3 py-2.5 ${meta.topBorder} ${meta.headerBg}`}
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  <span
                    className={`size-2 shrink-0 rounded-full ${meta.dotColor}`}
                    aria-hidden
                  />
                  <h3 className="truncate text-[12px] font-semibold text-zinc-900">
                    {stage}
                  </h3>
                </div>
                <span className="ml-2 shrink-0 rounded bg-white/90 px-1.5 py-0.5 text-[11px] font-semibold text-zinc-700 ring-1 ring-zinc-200/70">
                  {items.length}
                </span>
              </div>

              {/* Cards Stack — keeps source card visible as ghost slot while dragging */}
              <div className="erino-scroll flex-1 space-y-2 overflow-y-auto p-2">
                {items.map((lead) => {
                  const isDraggedCard =
                    isActivelyDragging && drag?.lead.id === lead.id;
                  const currentIdx = isDraggedCard ? -1 : nonDraggedCounter++;
                  const showInsertBefore =
                    isStageTargeted &&
                    !isDraggedCard &&
                    dropTarget?.index === currentIdx;

                  return (
                    <div key={lead.id} className="relative">
                      {showInsertBefore && <DropLine />}
                      <LeadCard
                        lead={lead}
                        isSelected={selectedLeadId === lead.id}
                        isGhostSource={isDraggedCard}
                        onPointerDown={(e) => handleCardPointerDown(e, lead)}
                      />
                    </div>
                  );
                })}

                {isStageTargeted && dropTarget?.index === totalNonDragged && (
                  <div className="relative pt-1">
                    <DropLine />
                  </div>
                )}

                {items.length === 0 && !isStageTargeted && (
                  <div className="rounded-lg border border-dashed border-zinc-300/80 px-3 py-6 text-center text-[11px] text-zinc-400">
                    Drag leads here
                  </div>
                )}
              </div>
            </section>
          );
        })}

        {/* Smooth Floating Card Preview while Dragging */}
        {drag?.active && (
          <div
            aria-hidden
            style={{
              position: "fixed",
              left: drag.clientX - drag.offsetX,
              top: drag.clientY - drag.offsetY,
              width: drag.width,
              zIndex: 70,
              pointerEvents: "none",
            }}
            className="rotate-[1.5deg] shadow-2xl"
          >
            <LeadCard lead={drag.lead} isSelected={false} isFloating />
          </div>
        )}
      </div>
    </div>
  );
}

function DropLine() {
  return (
    <div aria-hidden className="pointer-events-none relative z-10 h-0">
      <div className="absolute -top-[5px] right-0 left-0 flex items-center">
        <span className="size-2 rounded-full bg-[#6d28d9]" />
        <span className="h-[2.5px] flex-1 rounded-full bg-[#6d28d9]" />
        <span className="size-2 rounded-full bg-[#6d28d9]" />
      </div>
    </div>
  );
}

function LeadCard({
  lead,
  isSelected,
  isFloating,
  isGhostSource,
  onPointerDown,
}: {
  lead: Lead;
  isSelected: boolean;
  isFloating?: boolean;
  isGhostSource?: boolean;
  onPointerDown?: (e: React.PointerEvent<HTMLElement>) => void;
}) {
  return (
    <article
      data-kanban-card={lead.id}
      onPointerDown={onPointerDown}
      className={`group select-none rounded-lg border bg-white p-3 transition-shadow ${
        isFloating
          ? "border-[#6d28d9] ring-2 ring-[#6d28d9]/30"
          : isGhostSource
            ? "border-dashed border-[#6d28d9] bg-[#faf8ff] opacity-40"
            : isSelected
              ? "cursor-grab border-[#6d28d9] ring-2 ring-[#6d28d9]/20"
              : "cursor-grab border-[#e5e7eb] hover:border-zinc-300 hover:shadow-sm"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1">
          <GripVertical
            className="size-3.5 shrink-0 text-zinc-300 opacity-0 transition-opacity group-hover:opacity-100"
            aria-hidden
          />
          <h4 className="truncate text-[12.5px] font-semibold text-zinc-900">
            {lead.name}
          </h4>
        </div>
        <span
          title={`Owner: ${lead.owner}`}
          className={`grid size-6 shrink-0 place-items-center rounded-full text-[10px] font-semibold text-white ${ownerColor(lead.owner)}`}
        >
          {getInitials(lead.owner)}
        </span>
      </div>

      <div className="mt-2 space-y-1 text-[11px] text-zinc-600">
        <p className="flex items-center gap-1.5 truncate">
          <Phone className="size-3 shrink-0 text-zinc-400" />
          <span className="truncate">{lead.phone}</span>
        </p>
        <p className="flex items-center gap-1.5 truncate">
          <Mail className="size-3 shrink-0 text-zinc-400" />
          <span className="truncate">{lead.email}</span>
        </p>
        <p className="flex items-center gap-1.5 truncate">
          <Building2 className="size-3 shrink-0 text-zinc-400" />
          <span className="truncate">
            {lead.city} · {lead.projectsInterestedIn.split(",")[0]}
          </span>
        </p>
        <p className="flex items-center gap-1.5 truncate">
          <Layers className="size-3 shrink-0 text-zinc-400" />
          <span className="truncate">
            {lead.source} · {lead.requirementType} ({lead.budgetRange})
          </span>
        </p>
      </div>

      {(lead.notes.length > 0 || lead.extraInfo.length > 0) && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {lead.notes.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded bg-[#f3f0ff] px-1.5 py-0.5 text-[10px] font-medium text-[#5b21b6]">
              <StickyNote className="size-2.5" />
              {lead.notes.length} {lead.notes.length === 1 ? "note" : "notes"}
            </span>
          )}
          {lead.extraInfo.length > 0 && (
            <span className="inline-flex items-center gap-0.5 rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600">
              <Plus className="size-2.5" />
              {lead.extraInfo.length} extra info
            </span>
          )}
        </div>
      )}

      <div className="mt-2.5 flex items-center justify-between border-t border-zinc-100 pt-2 text-[10.5px]">
        <span className="text-zinc-400">{lead.daysInPipeline} days</span>

        {lead.followUpState === "Overdue" && (
          <span className="inline-flex items-center gap-1 font-medium text-rose-600">
            <span className="size-1.5 rounded-full bg-rose-500" />
            {lead.followUpLabel}
          </span>
        )}
        {lead.followUpState === "Today" && (
          <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Today
          </span>
        )}
        {lead.followUpState === "Upcoming" && (
          <span className="inline-flex items-center gap-1 font-medium text-sky-600">
            {lead.followUpLabel}
          </span>
        )}
        {lead.followUpState === "None" && (
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
              lead.recordStatus === "Lost"
                ? "bg-rose-50 text-rose-600"
                : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {lead.followUpLabel}
          </span>
        )}
      </div>
    </article>
  );
}
