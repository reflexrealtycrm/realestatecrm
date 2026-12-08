// Fills empty fields on existing properties from the old CRM's "All Residential" export.
// Usage: npm run db:fill-properties -- <rows.json> <matches.json> --backup <file> [--dry-run]
//   rows.json    JSON array of export rows keyed by heading ("Property ID", "Owner Mobile", ...)
//   matches.json { "PROPERTY_16947": "<propdesk.properties id>", ... } — one-to-one matches
// Only empty/null columns are written; values already in the CRM are never overwritten.
import { readFile, writeFile } from "node:fs/promises";
import { getServerServices } from "../src/server/auth.mjs";
import { PROPERTIES_SCHEMA_SQL } from "../src/server/properties-schema.mjs";
import { fields, text } from "./lib/property-export-fields.mjs";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const backupAt = args.indexOf("--backup");
const backup = backupAt >= 0 ? args[backupAt + 1] : "";
const [rowsFile, matchesFile] = args.filter((a, i) => !a.startsWith("--") && (backupAt < 0 || i !== backupAt + 1));
if (!rowsFile || !matchesFile || (!dryRun && !backup)) {
  console.error("Usage: npm run db:fill-properties -- <rows.json> <matches.json> --backup <file> [--dry-run]");
  process.exit(1);
}

let pool;
try {
  const rows = JSON.parse(await readFile(rowsFile, "utf8"));
  const matches = JSON.parse(await readFile(matchesFile, "utf8"));
  if (!Array.isArray(rows) || typeof matches !== "object" || !matches) throw new Error("Unexpected input files.");
  const byPropertyId = new Map(rows.map((r) => [text(r["Property ID"]), r]));
  const ids = Object.values(matches);
  if (new Set(ids).size !== ids.length) throw new Error("matches.json maps two export rows to one property.");

  pool = getServerServices().pool;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(614975389)");
    await client.query(PROPERTIES_SCHEMA_SQL);
    const before = await client.query("SELECT * FROM propdesk.properties WHERE id = ANY($1::uuid[]) FOR UPDATE", [ids]);
    if (!dryRun) await writeFile(backup, JSON.stringify(before.rows));
    const current = new Map(before.rows.map((r) => [r.id, r]));

    let changedRows = 0;
    const filled = {};
    for (const [propertyId, id] of Object.entries(matches)) {
      const source = byPropertyId.get(propertyId);
      const existing = current.get(id);
      if (!source || !existing) continue;
      const sets = [];
      const values = [];
      for (const [column, [value]] of Object.entries(fields(source))) {
        const empty = existing[column] == null || existing[column] === "";
        if (!empty || value == null || value === "") continue;
        values.push(value);
        sets.push(`${column} = $${values.length}`);
        filled[column] = (filled[column] ?? 0) + 1;
      }
      if (sets.length === 0) continue;
      changedRows += 1;
      values.push(id);
      await client.query(
        `UPDATE propdesk.properties SET ${sets.join(", ")}, updated_at = now() WHERE id = $${values.length}`,
        values,
      );
    }
    await client.query(dryRun ? "ROLLBACK" : "COMMIT");
    console.log(`${dryRun ? "Dry run — nothing saved. Would fill" : "Filled"} ${changedRows} of ${ids.length} matched properties.`);
    console.log("Fields filled:", Object.entries(filled).sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c} ${n}`).join(", "));
    if (!dryRun) console.log(`Backup of the previous values: ${backup}`);
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
} catch (error) {
  console.error("Property fill failed:", error.message ?? error);
  process.exitCode = 1;
} finally {
  await pool?.end();
}
