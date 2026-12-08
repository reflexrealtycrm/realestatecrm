// Adds the old CRM's "All Residential" rows that matched no existing property as new properties.
// Usage: npm run db:add-properties -- <rows.json> <matches.json> <batch-name> [--dry-run]
//   rows.json    JSON array of export rows keyed by heading
//   matches.json { "PROPERTY_16947": "<propdesk.properties id>", ... } — rows already filled; skipped here
// A batch already present is skipped, so re-running is safe. Undo: delete rows with that import_batch.
import { readFile } from "node:fs/promises";
import { getServerServices } from "../src/server/auth.mjs";
import { PROPERTIES_SCHEMA_SQL } from "../src/server/properties-schema.mjs";
import { fields, text } from "./lib/property-export-fields.mjs";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const [rowsFile, matchesFile, batch] = args.filter((a) => !a.startsWith("--"));
if (!rowsFile || !matchesFile || !batch || !/^[\w.-]{3,60}$/.test(batch)) {
  console.error("Usage: npm run db:add-properties -- <rows.json> <matches.json> <batch-name> [--dry-run]");
  process.exit(1);
}

const STATUS = { Available: "Active", Sold: "Sold", Rented: "Inactive", InActive: "Inactive" };
// "13-01-2022 18:44:31" (India time) → ISO timestamp.
function toTimestamp(v) {
  const m = /^(\d{2})-(\d{2})-(\d{4}) (\d{2}):(\d{2}):(\d{2})$/.exec(text(v));
  if (!m || Number(m[3]) < 1990) return null;
  return `${m[3]}-${m[2]}-${m[1]}T${m[4]}:${m[5]}:${m[6]}+05:30`;
}

function record(r) {
  const values = Object.fromEntries(Object.entries(fields(r)).map(([column, [value]]) => [column, value]));
  const price = Number(text(r["Expected Price"]));
  return {
    ...values,
    category: "Residential",
    sub_type: text(r["Property Sub Type"], 60),
    status: STATUS[text(r["Property Status"])] ?? "Active",
    price: Number.isFinite(price) && price > 0 && price < 1e11 ? Math.round(price) : null,
    location: [r["Area"], r["City"], r["State"], r["Country"]].map((v) => text(v)).filter(Boolean).join(", ").slice(0, 240),
    import_batch: batch,
    created_at: toTimestamp(r["Created"]),
    updated_at: toTimestamp(r["Last Updated"]) ?? toTimestamp(r["Created"]),
  };
}

let pool;
try {
  const rows = JSON.parse(await readFile(rowsFile, "utf8"));
  const matches = JSON.parse(await readFile(matchesFile, "utf8"));
  if (!Array.isArray(rows) || typeof matches !== "object" || !matches) throw new Error("Unexpected input files.");
  const fresh = rows.filter((r) => text(r["Property ID"]) && !(text(r["Property ID"]) in matches)).map(record);
  if (fresh.length === 0) throw new Error("No unmatched rows to add.");
  const columns = Object.keys(fresh[0]);

  pool = getServerServices().pool;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(614975389)");
    await client.query(PROPERTIES_SCHEMA_SQL);
    const existing = await client.query("SELECT count(*)::int AS n FROM propdesk.properties WHERE import_batch = $1", [batch]);
    if (existing.rows[0].n > 0) {
      await client.query("ROLLBACK");
      console.log(`Batch "${batch}" is already imported (${existing.rows[0].n} rows). Nothing changed.`);
    } else {
      let inserted = 0;
      const CHUNK = 300;
      for (let start = 0; start < fresh.length; start += CHUNK) {
        const values = [];
        const tuples = fresh.slice(start, start + CHUNK).map((rec) => {
          const base = values.length;
          values.push(...columns.map((c) => rec[c]));
          return `(${columns.map((c, i) => (c === "created_at" || c === "updated_at"
            ? `COALESCE($${base + i + 1}::timestamptz, now())`
            : `$${base + i + 1}`)).join(", ")})`;
        });
        const result = await client.query(
          `INSERT INTO propdesk.properties (${columns.join(", ")}) VALUES ${tuples.join(", ")}`, values);
        inserted += result.rowCount;
      }
      await client.query(dryRun ? "ROLLBACK" : "COMMIT");
      console.log(`${dryRun ? "Dry run — nothing saved. Would add" : "Added"} ${inserted} properties as batch "${batch}".`);
    }
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
} catch (error) {
  console.error("Property add failed:", error.message ?? error);
  process.exitCode = 1;
} finally {
  await pool?.end();
}
