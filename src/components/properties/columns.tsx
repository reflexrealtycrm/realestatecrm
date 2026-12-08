import type { ReactNode } from "react";
import { formatDate, formatINRShort } from "@/lib/format";
import { describeLocation, describeType, formatArea, type PropertyRecord } from "@/lib/properties";
import { CategoryIcon } from "./PropertyVisuals";

export type PropertyColumn = {
  id: string;
  label: string;
  defaultVisible: boolean;
  render: (p: PropertyRecord) => ReactNode;
};

const text = (v: string | number | null) => (v === null || v === "" ? <span className="text-slate-300">—</span> : v);
const muted = "text-[11.5px] text-slate-400";

/** Optional table columns ("Manage columns"). Status and Actions are always shown. */
export const PROPERTY_COLUMNS: PropertyColumn[] = [
  {
    id: "type", label: "Property type", defaultVisible: true,
    render: (p) => (
      <div className="flex items-center gap-2.5">
        <CategoryIcon category={p.category} className="size-8" />
        <div className="min-w-0">
          <p className="font-medium text-slate-900">{describeType(p)}</p>
          <p className={`max-w-[220px] truncate ${muted}`}>{p.title || p.propertyCode}</p>
        </div>
      </div>
    ),
  },
  { id: "code", label: "Property ID", defaultVisible: false, render: (p) => <span className="font-mono text-[12px]">{p.propertyCode}</span> },
  { id: "for", label: "Property for", defaultVisible: false, render: (p) => text(p.propertyFor) },
  {
    id: "location", label: "Location", defaultVisible: true,
    render: (p) => <p className="line-clamp-2 max-w-[240px]" title={describeLocation(p)}>{describeLocation(p) || text("")}</p>,
  },
  {
    id: "description", label: "Description", defaultVisible: true,
    render: (p) => (
      <>
        <p className="font-medium text-slate-900">{p.price ? formatINRShort(p.price) : p.expectedRent ? `${formatINRShort(p.expectedRent)}/mo` : "Price on request"}</p>
        <p className={muted}>{formatArea(p.areaSqft, p.plotAreaUnit)}{p.gst ? ` · GST ${p.gst.toLowerCase()}` : ""}</p>
      </>
    ),
  },
  { id: "unit", label: "Unit no.", defaultVisible: true, render: (p) => text(p.unitNumber) },
  { id: "carpet", label: "Carpet area", defaultVisible: true, render: (p) => formatArea(p.carpetAreaSqft, p.plotAreaUnit) },
  { id: "floor", label: "Floor", defaultVisible: true, render: (p) => text(p.floorNumber) },
  { id: "project", label: "Project", defaultVisible: false, render: (p) => text(p.project) },
  { id: "rent", label: "Expected rent", defaultVisible: false, render: (p) => (p.expectedRent ? `${formatINRShort(p.expectedRent)}/mo` : text("")) },
  { id: "bedrooms", label: "Bedrooms", defaultVisible: false, render: (p) => text(p.bhk) },
  { id: "bathrooms", label: "Bathrooms", defaultVisible: false, render: (p) => text(p.bathrooms) },
  { id: "furnishing", label: "Furnishings", defaultVisible: false, render: (p) => text(p.furnishing) },
  { id: "city", label: "City", defaultVisible: false, render: (p) => text(p.city) },
  { id: "owner", label: "Owner", defaultVisible: false, render: (p) => (p.ownerId || p.ownerMobile ? <><p>{p.ownerId || "—"}</p><p className={muted}>{p.ownerMobile}</p></> : text("")) },
  { id: "broker", label: "Broker", defaultVisible: false, render: (p) => (p.brokerFirstName || p.brokerMobile ? <><p>{p.brokerFirstName || "—"}</p><p className={muted}>{p.brokerMobile}</p></> : text("")) },
  { id: "source", label: "Source channel", defaultVisible: false, render: (p) => text(p.sourceChannel) },
  { id: "assigned", label: "Assigned to", defaultVisible: false, render: (p) => text(p.assignedTo) },
  { id: "updated", label: "Last updated", defaultVisible: false, render: (p) => <><p>{formatDate(p.updatedAt)}</p><p className={muted}>{p.updatedBy}</p></> },
];

export const DEFAULT_COLUMN_IDS = PROPERTY_COLUMNS.filter((c) => c.defaultVisible).map((c) => c.id);
