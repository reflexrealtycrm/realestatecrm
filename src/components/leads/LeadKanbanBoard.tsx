"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Building2,
  GripVertical,
  Layers,
  Mail,
  Phone,
  Plus,
  StickyNote,
} from "lucide-react";
import { LEAD_STAGES, STAGE_META, type Lead, type LeadStage } from "@/lib/data";
import { formatINRShort, getInitials } from "@/lib/format";
import { importedProject } from "@/lib/projects";

type Props = {
  leads: Lead[];
  selectedLeadId: string | null;
  onSelectLead: (lead: Lead) => void;
  onReorderLead: (leadId: string, stage: LeadStage, targetIndex: number) => void;
  onRequestStageMove: (lead: Lead, toStage: LeadStage, targetIndex?: number) => void;
};

type DragSession = {
  lead: Lead;
  pointerId: number;
  startX: number;
  startY: number;
  clientX: number;
  clientY: number;
  offsetX: number;
  offsetY: number;
  width: number;
  source: HTMLElement | null;
  fontFamily: string;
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

  const dragRef = useRef<DragSession | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);

  const grouped = useMemo(() => {
    const columns = Object.fromEntries<Lead[]>(LEAD_STAGES.map((stage) => [stage, []])) as Record<LeadStage, Lead[]>;
    for (const lead of leads) columns[lead.stage]?.push(lead);
    return columns;
  }, [leads]);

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

  function computeDropTarget(
    clientX: number,
    clientY: number,
    session: DragSession,
  ): DropTarget | null {
    const board = boardRef.current;
    if (!board) return null;

    let matchedCol: Element | null = null;
    let bestDist = Infinity;
    for (const col of board.children) {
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

    if (!(matchedCol instanceof HTMLElement)) return null;
    const stage = matchedCol.dataset.kanbanStage as LeadStage;
    const stack = matchedCol.querySelector<HTMLElement>("[data-kanban-stack]");
    const count = Number(stack?.dataset.kanbanStack ?? 0);
    const sourceIndex = session.source?.parentElement === stack
      ? Number(session.source?.dataset.kanbanIndex ?? -1)
      : -1;

    // Card wrappers are ordered vertically. Binary search avoids reading every
    // preceding card's layout when dragging over a long column.
    let index = 0;
    let end = count - Number(sourceIndex >= 0);
    while (stack && index < end) {
      const middle = Math.floor((index + end) / 2);
      const cardIndex = sourceIndex >= 0 && middle >= sourceIndex ? middle + 1 : middle;
      const rect = stack.children[cardIndex].getBoundingClientRect();
      if (clientY < rect.top + rect.height / 2) end = middle;
      else index = middle + 1;
    }

    return { stage, index };
  }

  const isDragSessionOpen = drag !== null;

  useEffect(() => {
    if (!isDragSessionOpen) return;

    let frameId: number | null = null;
    let previousFrameTime: number | null = null;
    let lastTarget: DropTarget | null = null;

    function requestDragFrame() {
      if (frameId === null) frameId = requestAnimationFrame(updateDrag);
    }

    function updateDrag(time: number) {
      frameId = null;
      const current = dragRef.current;
      const board = boardRef.current;
      if (!current?.active || !board) return;

      const { clientX, clientY, offsetX, offsetY } = current;
      const rect = board.getBoundingClientRect();
      const target = computeDropTarget(clientX, clientY, current);
      const edge = Math.min(90, rect.width / 2);
      const leftPressure = Math.max(0, (rect.left + edge - clientX) / edge);
      const rightPressure = Math.max(0, (clientX - rect.right + edge) / edge);
      const pressure = Math.min(1, rightPressure) - Math.min(1, leftPressure);
      const elapsed = previousFrameTime === null
        ? 1000 / 60
        : Math.min(time - previousFrameTime, 32);
      previousFrameTime = time;

      const scrollLeft = board.scrollLeft;
      const maxScroll = board.scrollWidth - board.clientWidth;
      const canScroll = pressure < 0 ? scrollLeft > 0 : scrollLeft < maxScroll;
      if (pressure !== 0 && canScroll && clientY >= rect.top && clientY <= rect.bottom) {
        const distance = Math.sign(pressure) * (120 + 900 * pressure ** 2) * elapsed / 1000;
        board.scrollLeft = scrollLeft + distance;
        requestDragFrame();
      } else {
        previousFrameTime = null;
      }

      const preview = previewRef.current;
      if (preview) {
        preview.style.transform = `translate3d(${clientX - offsetX}px, ${clientY - offsetY}px, 0) rotate(1.5deg)`;
      }

      if (lastTarget?.stage !== target?.stage || lastTarget?.index !== target?.index) {
        lastTarget = target;
        setDropTarget(target);
      }
    }

    function onPointerMove(e: PointerEvent) {
      const current = dragRef.current;
      if (!current || e.pointerId !== current.pointerId) return;

      current.clientX = e.clientX;
      current.clientY = e.clientY;
      if (!current.active) {
        if (Math.hypot(e.clientX - current.startX, e.clientY - current.startY) <= 6) return;
        current.active = true;
        setDrag({ ...current });
      }
      requestDragFrame();
    }

    function finishDrag() {
      if (frameId !== null) cancelAnimationFrame(frameId);
      frameId = null;
      dragRef.current = null;
      setDrag(null);
      setDropTarget(null);
    }

    function onPointerUp(e: PointerEvent) {
      const current = dragRef.current;
      if (!current || e.pointerId !== current.pointerId) return;

      const target = current.active
        ? computeDropTarget(e.clientX, e.clientY, current)
        : null;
      finishDrag();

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

    function onPointerCancel(e: PointerEvent) {
      if (e.pointerId === dragRef.current?.pointerId) finishDrag();
    }

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    window.addEventListener("scroll", requestDragFrame, { capture: true, passive: true });
    return () => {
      if (frameId !== null) cancelAnimationFrame(frameId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      window.removeEventListener("scroll", requestDragFrame, true);
    };
  }, [isDragSessionOpen]);

  const handleCardPointerDown = useCallback((e: React.PointerEvent<HTMLElement>, lead: Lead) => {
    if (e.button !== 0 || dragRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const session: DragSession = {
      lead,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      clientX: e.clientX,
      clientY: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      width: rect.width,
      source: e.currentTarget.parentElement,
      fontFamily: getComputedStyle(e.currentTarget).fontFamily,
      active: false,
    };
    dragRef.current = session;
    setDrag({ ...session });
  }, []);

  const isActivelyDragging = Boolean(drag?.active);

  return (
    <div className="flex h-full flex-col gap-2">
      {/* Kanban Columns */}
      <div
        ref={boardRef}
        className={`erino-scroll flex min-h-[540px] flex-1 gap-3 overflow-x-auto pb-3 ${
          isActivelyDragging ? "select-none" : ""
        }`}
      >
        {LEAD_STAGES.map((stage) => (
          <KanbanColumn
            key={stage}
            stage={stage}
            items={grouped[stage]}
            selectedLeadId={selectedLeadId}
            draggedId={drag?.active && drag.lead.stage === stage ? drag.lead.id : null}
            targetIndex={dropTarget?.stage === stage ? dropTarget.index : null}
            onCardPointerDown={handleCardPointerDown}
          />
        ))}
      </div>

      {/* Smooth Floating Card Preview while Dragging */}
      {drag?.active && createPortal(
        <div
          ref={previewRef}
          aria-hidden
          style={{
            position: "fixed",
            left: 0,
            top: 0,
            transform: `translate3d(${drag.clientX - drag.offsetX}px, ${drag.clientY - drag.offsetY}px, 0) rotate(1.5deg)`,
            width: drag.width,
            fontFamily: drag.fontFamily,
            zIndex: 70,
            pointerEvents: "none",
          }}
          className="shadow-2xl will-change-transform"
        >
          <LeadCard lead={drag.lead} isSelected={false} isFloating />
        </div>,
        document.body,
      )}
    </div>
  );
}

const KanbanColumn = memo(function KanbanColumn({
  stage,
  items,
  selectedLeadId,
  draggedId,
  targetIndex,
  onCardPointerDown,
}: {
  stage: LeadStage;
  items: Lead[];
  selectedLeadId: string | null;
  draggedId: string | null;
  targetIndex: number | null;
  onCardPointerDown: (e: React.PointerEvent<HTMLElement>, lead: Lead) => void;
}) {
  const meta = STAGE_META[stage];
  const isStageTargeted = targetIndex !== null;
  const totalNonDragged = items.length - Number(draggedId !== null);
  let nonDraggedCounter = 0;

  return (
    <section
      data-kanban-stage={stage}
      aria-label={`${stage} column`}
      className={`flex w-[272px] shrink-0 flex-col rounded-lg border bg-[#f4f5f7] ${
        isStageTargeted
          ? "border-[#6d28d9]"
          : "border-[#e5e7eb]"
      }`}
    >
      {/* Stage Column Header */}
      <div
        className={`flex items-center justify-between rounded-t-[7px] border-b border-[#e5e7eb] border-t-[3px] px-3 py-2.5 ${meta.topBorder} ${meta.headerBg} ${isStageTargeted ? "ring-2 ring-inset ring-violet-500" : ""}`}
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
      <div data-kanban-stack={items.length} className="erino-scroll flex-1 space-y-2 overflow-y-auto p-2">
        {items.map((lead, index) => {
          const isDraggedCard = draggedId === lead.id;
          const currentIdx = isDraggedCard ? -1 : nonDraggedCounter++;
          const showInsertBefore =
            isStageTargeted &&
            !isDraggedCard &&
            targetIndex === currentIdx;

          return (
            <div key={lead.id} className="relative" data-kanban-index={index}>
              {showInsertBefore && <DropLine />}
              <LeadCard
                lead={lead}
                isSelected={selectedLeadId === lead.id}
                isGhostSource={isDraggedCard}
                onPointerDown={onCardPointerDown}
              />
            </div>
          );
        })}

        {isStageTargeted && targetIndex === totalNonDragged && (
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
});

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

const LeadCard = memo(function LeadCard({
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
  onPointerDown?: (e: React.PointerEvent<HTMLElement>, lead: Lead) => void;
}) {
  const project = lead.projectsInterestedIn?.trim() || importedProject(lead);
  const location = [lead.city?.trim(), project].filter(Boolean).join(" · ");
  const phone = lead.phone?.trim();
  const email = lead.email?.trim();
  const budget = lead.budgetRange?.trim() || (lead.budgetAmount > 0 ? formatINRShort(lead.budgetAmount) : "");
  return (
    <article
      data-kanban-card={lead.id}
      onPointerDown={onPointerDown ? (e) => onPointerDown(e, lead) : undefined}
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
          <h4 className="break-words text-[14px] font-bold leading-snug text-zinc-950">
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
        {phone ? (
          <p className="mb-2 inline-flex max-w-full items-center gap-1.5 rounded-md bg-violet-50 px-2 py-1 text-[12px] font-semibold tabular-nums text-violet-900">
            <Phone className="size-3 shrink-0" aria-hidden />
            <span className="break-all">{phone}</span>
          </p>
        ) : (
          <p className="flex items-center gap-1.5 text-zinc-500">
            <Phone className="size-3 shrink-0 text-zinc-400" aria-hidden />
            Phone not recorded
          </p>
        )}
        <p className="flex items-center gap-1.5 truncate">
          <Mail className="size-3 shrink-0 text-zinc-400" />
          <span className={email ? "truncate" : "truncate text-zinc-500"}>{email || "Email not recorded"}</span>
        </p>
        {location && (
          <p className="flex items-center gap-1.5 truncate">
            <Building2 className="size-3 shrink-0 text-zinc-400" aria-hidden />
            <span className="truncate">{location}</span>
          </p>
        )}
        <p className="flex items-center gap-1.5 truncate">
          <Layers className="size-3 shrink-0 text-zinc-400" />
          <span className="truncate">
            {[lead.source, lead.requirementType, budget || "Budget not recorded"].filter(Boolean).join(" · ")}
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
});
