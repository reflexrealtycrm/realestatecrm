"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useLeadsStore } from "@/components/LeadsProvider";
import { PROJECTS } from "@/lib/data";
import { formatDateTime, formatINRShort } from "@/lib/format";
import {
  AREA_UNITS,
  EMPTY_PROPERTY,
  FACINGS,
  FURNISHINGS,
  GST_OPTIONS,
  PARKING_OPTIONS,
  PROPERTY_CATEGORIES,
  PROPERTY_FOR,
  propertyStatusOptions,
  normalizePropertyStatus,
  type PropertyStatus,
  SUB_TYPES,
  validatePropertyInput,
  type PropertyAssignee,
  type PropertyCategory,
  type PropertyInput,
  type PropertyRecord,
} from "@/lib/properties";
import { createProperty, updateProperty } from "./api";

const inputClass =
  "h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-3 focus:ring-blue-500/15";

/** Form state keeps every value as a string so fields can be empty while typing. */
type Draft = Record<keyof PropertyInput, string>;

function toDraft(p: PropertyInput): Draft {
  return Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v === null ? "" : String(v)])) as Draft;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="border-b border-slate-100 pb-1.5 text-[12px] font-semibold uppercase tracking-wide text-slate-500">{title}</h3>
      <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-3">{children}</div>
    </section>
  );
}

type FieldProps = {
  name: keyof PropertyInput;
  label: string;
  draft: Draft;
  set: (name: keyof PropertyInput, value: string) => void;
  span?: 1 | 2 | 3;
  hint?: string;
};

function TextField({ name, label, draft, set, span = 1, hint, type = "text", placeholder, list }: FieldProps & {
  type?: string;
  placeholder?: string;
  list?: string;
}) {
  const id = `pf-${name}`;
  return (
    <div className={span === 3 ? "sm:col-span-3" : span === 2 ? "sm:col-span-2" : ""}>
      <label htmlFor={id} className="mb-1 block text-[12.5px] font-medium text-slate-700">{label}</label>
      <input
        id={id}
        type={type}
        list={list}
        min={type === "number" ? 0 : undefined}
        inputMode={type === "number" ? "numeric" : type === "tel" ? "tel" : undefined}
        value={draft[name]}
        onChange={(e) => set(name, e.target.value)}
        placeholder={placeholder}
        className={inputClass}
      />
      {hint && <p className="mt-1 text-[11.5px] text-slate-400">{hint}</p>}
    </div>
  );
}

function SelectField({ name, label, draft, set, options, span = 1 }: FieldProps & { options: readonly (string | number)[] }) {
  const id = `pf-${name}`;
  const value = draft[name];
  return (
    <div className={span === 3 ? "sm:col-span-3" : span === 2 ? "sm:col-span-2" : ""}>
      <label htmlFor={id} className="mb-1 block text-[12.5px] font-medium text-slate-700">{label}</label>
      <select id={id} value={value} onChange={(e) => set(name, e.target.value)} className={inputClass}>
        <option value="">—</option>
        {value && !options.map(String).includes(value) && <option value={value}>{value}</option>}
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

function TextArea({ name, label, draft, set, hint }: FieldProps) {
  const id = `pf-${name}`;
  return (
    <div className="sm:col-span-3">
      <label htmlFor={id} className="mb-1 block text-[12.5px] font-medium text-slate-700">{label}</label>
      <textarea id={id} rows={3} value={draft[name]} onChange={(e) => set(name, e.target.value)} className={`${inputClass} h-auto py-2`} />
      {hint && <p className="mt-1 text-[11.5px] text-slate-400">{hint}</p>}
    </div>
  );
}

export function PropertyFormModal({ initial, staff, onCancel, onSaved }: {
  staff?: PropertyAssignee[];
  initial?: PropertyRecord;
  onCancel: () => void;
  onSaved: (property: PropertyRecord) => void;
}) {
  const { currentUser, isManager } = useLeadsStore();
  const [assignment, setAssignment] = useState<string | undefined>();
  const [draft, setDraft] = useState<Draft>(() => toDraft(initial ? { ...initial, status: normalizePropertyStatus(initial.status, initial.propertyFor ?? "") } : EMPTY_PROPERTY));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !saving) onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel, saving]);

  function set(name: keyof PropertyInput, value: string) {
    setDraft((d) => {
      const next = { ...d, [name]: value };
      if (name === "propertyFor") next.status = normalizePropertyStatus(d.status as PropertyStatus, value);
      if (name === "category") {
        const subTypes = value ? SUB_TYPES[value as PropertyCategory] : [];
        if (!subTypes.includes(next.subType)) next.subType = subTypes[0] ?? "";
      }
      return next;
    });
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = validatePropertyInput(draft);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setSaving(true);
    try {
      const property = { ...parsed.value, assignedUserId: assignment };
      onSaved(initial
        ? await updateProperty(initial.id, { property })
        : await createProperty(property));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the property.");
      setSaving(false);
    }
  }

  const f = { draft, set };
  const category = draft.category as PropertyCategory | "";
  const price = Number(draft.price);
  const rent = Number(draft.expectedRent);
  const area = Number(draft.areaSqft);
  const unit = draft.plotAreaUnit || "Sq. Ft.";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={() => !saving && onCancel()}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="property-form-title"
        onSubmit={handleSubmit}
        onMouseDown={(e) => e.stopPropagation()}
        noValidate
        className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="property-form-title" className="text-[16px] font-semibold text-slate-900">
              {initial ? `Edit property · ${initial.propertyCode}` : "Add property"}
            </h2>
            <p className="text-[12.5px] text-slate-500">Only a property name or a location is required. The Property ID is given automatically.</p>
          </div>
          <button type="button" onClick={onCancel} disabled={saving} aria-label="Close" className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div className="erino-scroll flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <Section title="Basic info">
            <SelectField name="propertyFor" label="Property for" options={PROPERTY_FOR} {...f} />
            <SelectField name="category" label="Category" options={PROPERTY_CATEGORIES} {...f} />
            <SelectField name="subType" label="Property sub type" options={category ? SUB_TYPES[category] : []} {...f} />
            <TextField name="title" label="Property name" placeholder="e.g. Sea-facing 3 BHK" span={2} {...f} />
            <SelectField name="status" label="Property status" options={propertyStatusOptions(draft.propertyFor)} {...f} />
            <TextField name="project" label="Project name" list="pf-projects" span={2} {...f} />
            <div>
              <label htmlFor="pf-assignedTo" className="mb-1 block text-[12.5px] font-medium text-slate-700">Assigned to</label>
              {isManager ? (
                <select
                  id="pf-assignedTo"
                  value={assignment ?? initial?.assignedUserId ?? (initial?.assignedTo ? "legacy" : "")}
                  onChange={(event) => setAssignment(event.target.value === "legacy" ? undefined : event.target.value)}
                  disabled={!staff}
                  className={inputClass}
                >
                  <option value="">Unassigned</option>
                  {initial?.assignedTo && !initial.assignedUserId && (
                    <option value="legacy">{initial.assignedTo} (imported)</option>
                  )}
                  {staff?.map(({ id, name, email }) => <option key={id} value={id}>{name} · {email}</option>)}
                </select>
              ) : (
                <input id="pf-assignedTo" value={initial?.assignedTo || currentUser} readOnly className={inputClass} />
              )}
            </div>
          </Section>

          <Section title="Size & layout">
            <SelectField name="bhk" label="Total bedrooms" options={[1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8]} {...f} />
            <TextField name="bathrooms" label="Total bathrooms" type="number" {...f} />
            <SelectField name="plotAreaUnit" label="Plot unit of area" options={AREA_UNITS} {...f} />
            <TextField name="areaSqft" label={`Saleable / built-up area (${unit})`} type="number" {...f} />
            <TextField name="carpetAreaSqft" label={`Carpet area (${unit})`} type="number" {...f} />
            <TextField name="terraceArea" label={`Terrace area (${unit})`} type="number" {...f} />
            <TextField name="building" label="Building / plot" {...f} />
            <TextField name="wing" label="Wing" {...f} />
            <TextField name="unitNumber" label="Unit no." {...f} />
            <TextField name="floorNumber" label="Floor" {...f} />
            <TextField name="totalFloors" label="No. of floors" type="number" {...f} />
            <SelectField name="facing" label="Facing" options={FACINGS} {...f} />
            <SelectField name="furnishing" label="Furnishings" options={FURNISHINGS} {...f} />
            <SelectField name="parking" label="Parking" options={PARKING_OPTIONS} {...f} />
            <TextField name="carParkings" label="No. of car parkings" type="number" {...f} />
          </Section>

          <Section title="Price">
            <TextField name="price" label="Expected price (₹)" type="number" hint={price > 0 ? `${formatINRShort(price)}${area > 0 ? ` · ₹${Math.round(price / area).toLocaleString("en-IN")} / ${unit}` : ""}` : undefined} {...f} />
            <TextField name="expectedRent" label="Expected rent (₹ / month)" type="number" hint={rent > 0 ? formatINRShort(rent) : undefined} {...f} />
            <SelectField name="gst" label="GST" options={GST_OPTIONS} {...f} />
          </Section>

          <Section title="Location">
            <TextField name="street" label="Street" span={2} {...f} />
            <TextField name="landmark" label="Landmark" {...f} />
            <TextField name="locality" label="Locality / street" {...f} />
            <TextField name="areaName" label="Area" {...f} />
            <TextField name="city" label="City" {...f} />
            <TextField name="state" label="State" {...f} />
            <TextField name="country" label="Country" {...f} />
            <TextField name="location" label="Full address" span={3} hint="Older imported properties keep their address here." {...f} />
          </Section>

          <Section title="Owner & broker">
            <details className="rounded-lg border border-slate-200 p-3 sm:col-span-3">
              <summary className="cursor-pointer text-[13px] font-medium text-slate-700">Owner ID</summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <TextField name="ownerId" label="Owner ID" {...f} />
                <TextField name="ownerName" label="Owner name" {...f} />
                <TextField name="ownerMobile" label="Owner mobile" type="tel" {...f} />
                <TextField name="ownerEmail" label="Owner email" type="email" {...f} />
              </div>
            </details>
            <details className="rounded-lg border border-slate-200 p-3 sm:col-span-3">
              <summary className="cursor-pointer text-[13px] font-medium text-slate-700">Broker ID</summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <TextField name="brokerId" label="Broker ID" {...f} />
                <TextField name="brokerFirstName" label="Broker first name" {...f} />
                <TextField name="brokerMobile" label="Broker mobile" type="tel" {...f} />
                <TextField name="brokerEmail" label="Broker email" type="email" {...f} />
              </div>
            </details>
            <TextField name="sourceChannel" label="Source channel" {...f} />
          </Section>

          <Section title="Comments">
            <TextArea name="internalComments" label="Internal comments" hint="Private: only your team sees these." {...f} />
            <TextArea name="description" label="External comments" hint="Public: can be shown on your website later." {...f} />
          </Section>

          {initial && (
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-[12px] text-slate-500">
              Created {formatDateTime(initial.createdAt)}{initial.createdBy ? ` by ${initial.createdBy}` : ""} · Last updated{" "}
              {formatDateTime(initial.updatedAt)}{initial.updatedBy ? ` by ${initial.updatedBy}` : ""}
            </p>
          )}
          <datalist id="pf-projects">{PROJECTS.map((p) => <option key={p} value={p} />)}</datalist>
        </div>

        {error && <p role="alert" className="border-t border-red-100 bg-red-50 px-6 py-2 text-[12.5px] text-red-700">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50/60 px-6 py-3.5">
          <button type="button" onClick={onCancel} disabled={saving} className="h-9 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="h-9 rounded-lg bg-red-600 px-4 text-[13px] font-medium text-white shadow-xs hover:bg-red-700 disabled:opacity-60">
            {saving ? "Saving…" : initial ? "Save changes" : "Add property"}
          </button>
        </div>
      </form>
    </div>
  );
}
