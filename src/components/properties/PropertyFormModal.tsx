"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { PROJECTS } from "@/lib/data";
import { formatINRShort } from "@/lib/format";
import {
  AMENITIES,
  FACINGS,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  hasBedrooms,
  type Property,
  type PropertyStatus,
  type PropertyType,
} from "@/lib/properties";

const inputClass =
  "h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-3 focus:ring-blue-500/15 aria-[invalid=true]:border-red-400";

function Field({ label, htmlFor, error, hint, children, className = "" }: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[12.5px] font-medium text-slate-700">{label}</label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="mt-1 text-[12px] text-red-600">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-[12px] text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
}

/** Builds a short code like "SKY-1203" from the project name and unit. */
function suggestCode(project: string, unit: string) {
  const prefix = project.replace(/[^A-Za-z ]/g, "").split(/\s+/).filter(Boolean).slice(0, 3).map((w) => w[0]).join("").toUpperCase() || "PRP";
  const digits = unit.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(-6);
  return digits ? `${prefix}-${digits}` : prefix;
}

export function PropertyFormModal({ initial, onCancel, onSave }: {
  initial?: Property;
  onCancel: () => void;
  onSave: (property: Property) => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [project, setProject] = useState(initial?.project ?? PROJECTS[0]);
  const [type, setType] = useState<PropertyType>(initial?.type ?? "Apartment");
  const [status, setStatus] = useState<PropertyStatus>(initial?.status ?? "Available");
  const [bhk, setBhk] = useState(String(initial?.bhk ?? 2));
  const [area, setArea] = useState(initial ? String(initial.areaSqft) : "");
  const [price, setPrice] = useState(initial ? String(initial.price) : "");
  const [unit, setUnit] = useState(initial?.unit ?? "");
  const [code, setCode] = useState(initial?.code ?? "");
  const [floor, setFloor] = useState(initial?.floor ?? "");
  const [facing, setFacing] = useState(initial?.facing ?? "East");
  const [location, setLocation] = useState(initial?.location ?? "");
  const [amenities, setAmenities] = useState<string[]>(initial?.amenities ?? []);
  const [description, setDescription] = useState(initial?.description ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  const withBedrooms = hasBedrooms(type);
  const priceNumber = Number(price);
  const areaNumber = Number(area);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = "Enter a title.";
    if (!project.trim()) next.project = "Enter the project name.";
    if (!(areaNumber > 0)) next.area = "Enter the area in sq ft.";
    if (!(priceNumber > 0)) next.price = "Enter the price in rupees.";
    if (withBedrooms && !(Number(bhk) >= 1)) next.bhk = "Choose the number of bedrooms.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    onSave({
      id: initial?.id ?? crypto.randomUUID(),
      code: code.trim() || suggestCode(project, unit),
      title: title.trim(),
      project: project.trim(),
      type,
      status,
      bhk: withBedrooms ? Number(bhk) : 0,
      areaSqft: Math.round(areaNumber),
      price: Math.round(priceNumber),
      unit: unit.trim(),
      floor: type === "Plot" ? "" : floor.trim(),
      facing,
      location: location.trim(),
      amenities,
      description: description.trim(),
      interestedLeadIds: initial?.interestedLeadIds ?? [],
      updatedAt: new Date().toISOString().slice(0, 10),
    });
  }

  // Hide a field's error as soon as the user edits it; it is re-checked on submit.
  function clearError(key: string) {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  const invalid = (key: string) => ({
    "aria-invalid": Boolean(errors[key]),
    "aria-describedby": errors[key] ? `pf-${key}-error` : undefined,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={onCancel}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="property-form-title"
        onSubmit={handleSubmit}
        onMouseDown={(e) => e.stopPropagation()}
        noValidate
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="property-form-title" className="text-[16px] font-semibold text-slate-900">
              {initial ? "Edit property" : "Add property"}
            </h2>
            <p className="text-[12.5px] text-slate-500">Details buyers and your team will see.</p>
          </div>
          <button type="button" onClick={onCancel} aria-label="Close" className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div className="erino-scroll flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <fieldset>
            <legend className="mb-2 text-[12.5px] font-medium text-slate-700">Property type</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PROPERTY_TYPES.map((t) => (
                <label
                  key={t}
                  className={`flex cursor-pointer items-center justify-center rounded-lg border px-3 py-2 text-[13px] font-medium transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-blue-500/30 ${
                    type === t ? "border-blue-500 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-600 hover:border-slate-300"
                  }`}
                >
                  <input type="radio" name="type" value={t} checked={type === t} onChange={() => setType(t)} className="sr-only" />
                  {t}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Title" htmlFor="pf-title" error={errors.title} className="sm:col-span-2">
              <input id="pf-title" autoFocus value={title} onChange={(e) => { setTitle(e.target.value); clearError("title"); }} placeholder="e.g. 3 BHK with city view" className={inputClass} {...invalid("title")} />
            </Field>
            <Field label="Project" htmlFor="pf-project" error={errors.project}>
              <input id="pf-project" list="pf-projects" value={project} onChange={(e) => { setProject(e.target.value); clearError("project"); }} className={inputClass} {...invalid("project")} />
              <datalist id="pf-projects">
                {PROJECTS.map((p) => <option key={p} value={p} />)}
              </datalist>
            </Field>
            <Field label="Location" htmlFor="pf-location">
              <input id="pf-location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Baner, Pune" className={inputClass} />
            </Field>
            <Field label={type === "Plot" ? "Plot number" : "Tower / unit"} htmlFor="pf-unit">
              <input id="pf-unit" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder={type === "Plot" ? "e.g. Plot 27" : "e.g. Tower A · 1203"} className={inputClass} />
            </Field>
            <Field label="Unit code" htmlFor="pf-code" hint={code ? undefined : `Auto: ${suggestCode(project, unit)}`}>
              <input id="pf-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Leave blank to auto-generate" className={`${inputClass} font-mono`} />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {withBedrooms && (
              <Field label="Bedrooms" htmlFor="pf-bhk" error={errors.bhk}>
                <select id="pf-bhk" value={bhk} onChange={(e) => setBhk(e.target.value)} className={inputClass}>
                  {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} BHK</option>)}
                </select>
              </Field>
            )}
            <Field label={type === "Plot" || type === "Villa" ? "Plot area (sq ft)" : "Carpet area (sq ft)"} htmlFor="pf-area" error={errors.area}>
              <input id="pf-area" type="number" min={1} inputMode="numeric" value={area} onChange={(e) => { setArea(e.target.value); clearError("area"); }} placeholder="1200" className={inputClass} {...invalid("area")} />
            </Field>
            {type !== "Plot" && (
              <Field label="Floor" htmlFor="pf-floor">
                <input id="pf-floor" value={floor} onChange={(e) => setFloor(e.target.value)} placeholder="12 of 22" className={inputClass} />
              </Field>
            )}
            <Field label="Facing" htmlFor="pf-facing">
              <select id="pf-facing" value={facing} onChange={(e) => setFacing(e.target.value)} className={inputClass}>
                {FACINGS.map((f) => <option key={f}>{f}</option>)}
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Price (₹)"
              htmlFor="pf-price"
              error={errors.price}
              hint={priceNumber > 0 ? `${formatINRShort(priceNumber)}${areaNumber > 0 ? ` · ₹${Math.round(priceNumber / areaNumber).toLocaleString("en-IN")}/sq ft` : ""}` : undefined}
            >
              <input id="pf-price" type="number" min={1} inputMode="numeric" value={price} onChange={(e) => { setPrice(e.target.value); clearError("price"); }} placeholder="14500000" className={inputClass} {...invalid("price")} />
            </Field>
            <Field label="Status" htmlFor="pf-status">
              <select id="pf-status" value={status} onChange={(e) => setStatus(e.target.value as PropertyStatus)} className={inputClass}>
                {PROPERTY_STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
          </div>

          <fieldset>
            <legend className="mb-2 text-[12.5px] font-medium text-slate-700">Amenities</legend>
            <div className="flex flex-wrap gap-2">
              {AMENITIES.map((a) => {
                const on = amenities.includes(a);
                return (
                  <label
                    key={a}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-[12.5px] transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-blue-500/30 ${
                      on ? "border-blue-500 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => setAmenities((prev) => (on ? prev.filter((x) => x !== a) : [...prev, a]))}
                      className="sr-only"
                    />
                    {a}
                  </label>
                );
              })}
            </div>
          </fieldset>

          <Field label="Description" htmlFor="pf-description">
            <textarea id="pf-description" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Highlights, view, condition…" className={`${inputClass} h-auto py-2`} />
          </Field>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50/60 px-6 py-3.5">
          <button type="button" onClick={onCancel} className="h-9 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50">
            Cancel
          </button>
          <button type="submit" className="h-9 rounded-lg bg-blue-600 px-4 text-[13px] font-medium text-white shadow-xs hover:bg-blue-700">
            {initial ? "Save changes" : "Add property"}
          </button>
        </div>
      </form>
    </div>
  );
}
