/**
 * Builds a CSV file that opens cleanly in Excel: UTF-8 BOM (keeps ₹ and Indian names readable),
 * quoted cells, and a leading apostrophe on values Excel would run as formulas.
 */
export function toCsv(headers: string[], rows: unknown[][]): string {
  const cell = (v: unknown) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s) && !/^[+-]?\d[\d\s.,]*$/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + [headers, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}

/** File name like "contacts-2026-12-08.csv". */
export function csvFileName(prefix: string) {
  return `${prefix}-${new Date().toISOString().slice(0, 10)}.csv`;
}

export const MAX_EXPORT_ROWS = 20000;
