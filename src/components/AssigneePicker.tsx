"use client";

export function AssigneePicker({ value, options, onChange }: {
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}) {
  const selected = value.split(",").map((name) => name.trim()).filter(Boolean);
  const names = [...new Set([...options, ...selected])];

  return (
    <details className="rounded-lg border border-slate-200 bg-white text-[12.5px] text-slate-700">
      <summary className="cursor-pointer px-3 py-2">
        Assigned to {selected.length > 0 ? `(${selected.length})` : ""}
      </summary>
      <div className="max-h-44 space-y-1 overflow-y-auto border-t border-slate-100 px-3 py-2">
        {names.map((name) => (
          <label key={name} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={selected.includes(name)}
              onChange={(event) => onChange((event.target.checked
                ? [...selected, name]
                : selected.filter((person) => person !== name)).join(", "))}
            />
            {name}
          </label>
        ))}
        {names.length === 0 && <p>No assignees available.</p>}
      </div>
    </details>
  );
}
