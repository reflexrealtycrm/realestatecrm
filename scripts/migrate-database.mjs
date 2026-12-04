import { getMigrations } from "better-auth/db/migration";
import { getServerServices } from "../src/server/auth.mjs";

let pool;
try {
  const services = getServerServices();
  pool = services.pool;
  const client = await pool.connect();
  try {
    // Serialize setup across operators targeting the same database.
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(614975389)");
    const migrations = await getMigrations(services.auth.options);
    await migrations.runMigrations();
    await client.query(`
      CREATE SCHEMA IF NOT EXISTS propdesk;
      CREATE TABLE IF NOT EXISTS propdesk.collections (
        name text PRIMARY KEY,
        revision integer NOT NULL DEFAULT 0 CHECK (revision >= 0),
        records jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(records) = 'array'),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      -- Recreate the allowed-names check so databases set up earlier accept new collections.
      ALTER TABLE propdesk.collections DROP CONSTRAINT IF EXISTS collections_name_check;
      ALTER TABLE propdesk.collections ADD CONSTRAINT collections_name_check
        CHECK (name IN ('leads', 'integrations', 'calls', 'messages', 'invoices', 'properties'));
      INSERT INTO propdesk.collections (name)
      VALUES ('leads'), ('integrations'), ('calls'), ('messages'), ('invoices'), ('properties')
      ON CONFLICT (name) DO NOTHING;
    `);
    await client.query("COMMIT");
    console.log("CRM and staff authentication tables are ready.");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
} catch (error) {
  console.error("Database setup failed.", error.code ?? error.name);
  process.exitCode = 1;
} finally {
  await pool?.end();
}
