// Client requirements ("what this person wants to buy or rent"), imported from the old CRM's
// enquiry exports. Linked to a contact by client code when the mobile number matches.
// Idempotent: safe to run on every migrate/import.
export const REQUIREMENTS_SCHEMA_SQL = `
  CREATE SEQUENCE IF NOT EXISTS propdesk.requirement_code_seq START 100000;
  CREATE TABLE IF NOT EXISTS propdesk.requirements (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    enquiry_code text NOT NULL DEFAULT ('REQ_' || nextval('propdesk.requirement_code_seq')),
    purpose text NOT NULL CHECK (purpose IN ('Buy', 'Rent')),
    category text NOT NULL CHECK (category IN ('Residential', 'Commercial')),
    property_type text NOT NULL DEFAULT '',
    client_name text NOT NULL DEFAULT '',
    mobile text NOT NULL DEFAULT '',
    alt_mobile text NOT NULL DEFAULT '',
    email text NOT NULL DEFAULT '',
    contact_code text,
    beds text NOT NULL DEFAULT '',
    budget_min bigint CHECK (budget_min >= 0),
    budget_max bigint CHECK (budget_max >= 0),
    area_min integer CHECK (area_min >= 0),
    area_max integer CHECK (area_max >= 0),
    areas text NOT NULL DEFAULT '',
    locality text NOT NULL DEFAULT '',
    city text NOT NULL DEFAULT '',
    preferred_projects text NOT NULL DEFAULT '',
    furniture text NOT NULL DEFAULT '',
    stage text NOT NULL DEFAULT '',
    status text NOT NULL DEFAULT '',
    assigned_to text NOT NULL DEFAULT '',
    source text NOT NULL DEFAULT '',
    sub_source text NOT NULL DEFAULT '',
    comments text NOT NULL DEFAULT '',
    created_by text NOT NULL DEFAULT '',
    updated_by text NOT NULL DEFAULT '',
    import_batch text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE UNIQUE INDEX IF NOT EXISTS requirements_code_idx ON propdesk.requirements (enquiry_code);
  CREATE INDEX IF NOT EXISTS requirements_contact_idx ON propdesk.requirements (contact_code);
  CREATE INDEX IF NOT EXISTS requirements_created_idx ON propdesk.requirements (created_at DESC, id);
  -- Tables created before codes were generated here get the default too.
  ALTER TABLE propdesk.requirements
    ALTER COLUMN enquiry_code SET DEFAULT ('REQ_' || nextval('propdesk.requirement_code_seq'));
  -- Soft delete: removed requirements are hidden but can be restored.
  ALTER TABLE propdesk.requirements ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
`;
