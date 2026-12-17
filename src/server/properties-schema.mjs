// Property inventory lives in its own table (one row per unit) so large
// inventories can be searched, filtered and paginated in the database.
// Shared by the setup and import scripts; safe to run repeatedly.
export const PROPERTIES_SCHEMA_SQL = `
  CREATE SCHEMA IF NOT EXISTS propdesk;
  CREATE TABLE IF NOT EXISTS propdesk.properties (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    category text CHECK (category IN ('Residential', 'Commercial', 'Agricultural')),
    sub_type text NOT NULL DEFAULT '',
    status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive', 'Sold', 'Rented')),
    title text NOT NULL DEFAULT '',
    location text NOT NULL DEFAULT '',
    project text NOT NULL DEFAULT '',
    unit_number text NOT NULL DEFAULT '',
    floor_number text NOT NULL DEFAULT '',
    bhk numeric(3, 1) CHECK (bhk >= 0),
    price bigint CHECK (price >= 0),
    gst text CHECK (gst IN ('Inclusive', 'Exclusive')),
    area_sqft integer CHECK (area_sqft >= 0),
    carpet_area_sqft integer CHECK (carpet_area_sqft >= 0),
    facing text NOT NULL DEFAULT '',
    description text NOT NULL DEFAULT '',
    interested_lead_ids text[] NOT NULL DEFAULT '{}',
    import_batch text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    deleted_at timestamptz
  );
  -- Full property sheet fields (added after the first release; safe to re-run).
  CREATE SEQUENCE IF NOT EXISTS propdesk.property_code_seq;
  ALTER TABLE propdesk.properties
    ADD COLUMN IF NOT EXISTS property_code text
      NOT NULL DEFAULT ('PR-' || lpad(nextval('propdesk.property_code_seq')::text, 6, '0')),
    ADD COLUMN IF NOT EXISTS property_for text CHECK (property_for IN ('Sale', 'Rent', 'Both')),
    ADD COLUMN IF NOT EXISTS owner_name text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS broker_id text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS broker_email text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS owner_id text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS expected_rent bigint CHECK (expected_rent >= 0),
    ADD COLUMN IF NOT EXISTS area_name text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS assigned_to text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS furnishing text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS bathrooms smallint CHECK (bathrooms >= 0),
    ADD COLUMN IF NOT EXISTS street text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS landmark text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS building text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS locality text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS city text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS state text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS country text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS parking text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS car_parkings smallint CHECK (car_parkings >= 0),
    ADD COLUMN IF NOT EXISTS internal_comments text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS plot_area_unit text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS owner_mobile text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS owner_email text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS source_channel text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS broker_mobile text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS broker_first_name text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS wing text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS terrace_area integer CHECK (terrace_area >= 0),
    ADD COLUMN IF NOT EXISTS total_floors smallint CHECK (total_floors >= 0),
    ADD COLUMN IF NOT EXISTS created_by text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS updated_by text NOT NULL DEFAULT '';
  ALTER TABLE propdesk.properties DROP CONSTRAINT IF EXISTS properties_status_check;
  UPDATE propdesk.properties SET status = 'Rented' WHERE property_for = 'Rent' AND status = 'Sold';
  ALTER TABLE propdesk.properties ADD CONSTRAINT properties_status_check
    CHECK (status IN ('Active', 'Inactive', 'Sold', 'Rented'));
  CREATE UNIQUE INDEX IF NOT EXISTS properties_code_idx ON propdesk.properties (property_code);
  CREATE INDEX IF NOT EXISTS properties_city_idx ON propdesk.properties (city) WHERE deleted_at IS NULL;
  CREATE INDEX IF NOT EXISTS properties_assigned_idx ON propdesk.properties (assigned_to) WHERE deleted_at IS NULL;
  CREATE INDEX IF NOT EXISTS properties_live_created_idx
    ON propdesk.properties (created_at DESC, id) WHERE deleted_at IS NULL;
  CREATE INDEX IF NOT EXISTS properties_status_category_idx
    ON propdesk.properties (status, category) WHERE deleted_at IS NULL;
  CREATE INDEX IF NOT EXISTS properties_leads_idx
    ON propdesk.properties USING gin (interested_lead_ids);
  CREATE INDEX IF NOT EXISTS properties_import_batch_idx
    ON propdesk.properties (import_batch) WHERE import_batch IS NOT NULL;
`;

// Bind legacy assignments only when the name identifies one existing account.
export const PROPERTY_ASSIGNMENT_SCHEMA_SQL = `
  DO $$
  BEGIN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'propdesk' AND table_name = 'properties' AND column_name = 'assigned_user_id'
    ) THEN
      ALTER TABLE propdesk.properties ADD COLUMN assigned_user_id text
        REFERENCES public.propdesk_user(id) ON DELETE SET NULL;
      WITH staff AS (
        SELECT lower(trim(name)) AS name, min(id) AS id
        FROM public.propdesk_user
        WHERE trim(name) <> ''
        GROUP BY 1 HAVING count(*) = 1
      )
      UPDATE propdesk.properties p
      SET assigned_user_id = staff.id
      FROM staff
      WHERE lower(trim(p.assigned_to)) = staff.name;
    END IF;
  END $$;
  CREATE INDEX IF NOT EXISTS properties_assigned_user_idx
    ON propdesk.properties (assigned_user_id) WHERE deleted_at IS NULL;
`;
