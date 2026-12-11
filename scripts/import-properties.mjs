// Bulk-imports properties from a JSON array into propdesk.properties.
// Usage: npm run db:import-properties -- <file.json> <batch-name>
// Each record: { category, subType, status, location, unitNumber, floorNumber,
//   price, gst, areaSqft, carpetAreaSqft, title?, project?, description? }.
// The batch name makes the import safe to re-run: a batch already present is skipped.
import { readFile } from "node:fs/promises";
import { getServerServices } from "../src/server/auth.mjs";
import { PROPERTIES_SCHEMA_SQL } from "../src/server/properties-schema.mjs";

const [file, batch] = process.argv.slice(2);
if (!file || !batch || !/^[\w.-]{3,60}$/.test(batch)) {
  console.error("Usage: npm run db:import-properties -- <file.json> <batch-name>");
  process.exit(1);
}

const COLUMNS = [
  "category", "sub_type", "status", "title", "location", "project", "unit_number", "floor_number",
  "price", "gst", "area_sqft", "carpet_area_sqft", "description", "import_batch",
];
const CHUNK = 1000;

function row(r) {
  const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const int = (v) => (Number.isFinite(v) && v > 0 ? Math.round(v) : null);
  return [
    ["Residential", "Commercial", "Agricultural"].includes(r.category) ? r.category : null,
    text(r.subType, 60),
    ["Active", "Inactive", "Sold", "Rented"].includes(r.status) ? r.status : "Active",
    text(r.title, 160),
    text(r.location, 240),
    text(r.project, 160),
    text(r.unitNumber, 40),
    text(r.floorNumber, 20),
    int(r.price),
    ["Inclusive", "Exclusive"].includes(r.gst) ? r.gst : null,
    int(r.areaSqft),
    int(r.carpetAreaSqft),
    text(r.description, 2000),
    batch,
  ];
}

let pool;
try {
  const records = JSON.parse(await readFile(file, "utf8"));
  if (!Array.isArray(records)) throw new Error("The file must contain a JSON array.");
  pool = getServerServices().pool;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(614975389)");
    await client.query(PROPERTIES_SCHEMA_SQL);
    const existing = await client.query(
      "SELECT count(*)::int AS n FROM propdesk.properties WHERE import_batch = $1", [batch]);
    if (existing.rows[0].n > 0) {
      await client.query("ROLLBACK");
      console.log(`Batch "${batch}" is already imported (${existing.rows[0].n} rows). Nothing changed.`);
    } else {
      // Spread created_at by row order so the newest-first listing keeps the file's order.
      for (let start = 0; start < records.length; start += CHUNK) {
        const chunk = records.slice(start, start + CHUNK);
        const values = [];
        const tuples = chunk.map((r, i) => {
          const base = values.length;
          values.push(...row(r));
          const cols = COLUMNS.map((_, c) => `$${base + c + 1}`).join(", ");
          return `(${cols}, now() - make_interval(secs => ${start + i}))`;
        });
        await client.query(
          `INSERT INTO propdesk.properties (${COLUMNS.join(", ")}, created_at) VALUES ${tuples.join(", ")}`,
          values,
        );
        console.log(`Imported ${Math.min(start + CHUNK, records.length)} / ${records.length}`);
      }
      await client.query("COMMIT");
      console.log(`Done: ${records.length} properties imported as batch "${batch}".`);
    }
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
} catch (error) {
  console.error("Property import failed:", error.message ?? error);
  process.exitCode = 1;
} finally {
  await pool?.end();
}
