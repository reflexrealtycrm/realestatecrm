import { getMigrations } from "better-auth/db/migration";
import { TEAM_SCHEMA_SQL } from "../src/server/team-schema.mjs";
import { getServerServices } from "../src/server/auth.mjs";
import { PROPERTIES_SCHEMA_SQL, PROPERTY_ASSIGNMENT_SCHEMA_SQL } from "../src/server/properties-schema.mjs";
import { CONTACTS_SCHEMA_SQL } from "../src/server/contacts-schema.mjs";
import { REQUIREMENTS_SCHEMA_SQL } from "../src/server/requirements-schema.mjs";
import { HELP_SCHEMA_SQL } from "../src/server/help-schema.mjs";
import { RECYCLE_BIN_SCHEMA_SQL } from "../src/server/recycle-bin-schema.mjs";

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
    await client.query(TEAM_SCHEMA_SQL);
    // Staff created before roles existed keep full access: make them managers once.
    // New staff get "sales" from the auth config unless create-staff says otherwise.
    await client.query(`UPDATE propdesk_user SET role = 'manager' WHERE role IS NULL`);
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
    await client.query(PROPERTIES_SCHEMA_SQL);
    await client.query(PROPERTY_ASSIGNMENT_SCHEMA_SQL);
    await client.query(CONTACTS_SCHEMA_SQL);
    await client.query(REQUIREMENTS_SCHEMA_SQL);
    await client.query(HELP_SCHEMA_SQL);
    await client.query(RECYCLE_BIN_SCHEMA_SQL);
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
