// Contacts directory (client list imported from the old CRM, plus contacts added here).
// Idempotent: safe to run on every migrate/import.
export const CONTACTS_SCHEMA_SQL = `
  CREATE SEQUENCE IF NOT EXISTS propdesk.contact_code_seq START 20000;
  CREATE TABLE IF NOT EXISTS propdesk.contacts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    client_code text NOT NULL DEFAULT ('CLIENT_' || nextval('propdesk.contact_code_seq')),
    display_name text NOT NULL DEFAULT '',
    first_name text NOT NULL DEFAULT '',
    last_name text NOT NULL DEFAULT '',
    designation text NOT NULL DEFAULT '',
    company text NOT NULL DEFAULT '',
    mobile text NOT NULL DEFAULT '',
    alt_mobile text NOT NULL DEFAULT '',
    office_phone text NOT NULL DEFAULT '',
    other_phone text NOT NULL DEFAULT '',
    email text NOT NULL DEFAULT '',
    office_email text NOT NULL DEFAULT '',
    alt_email text NOT NULL DEFAULT '',
    area text NOT NULL DEFAULT '',
    city text NOT NULL DEFAULT '',
    state text NOT NULL DEFAULT '',
    country text NOT NULL DEFAULT '',
    source_channel text NOT NULL DEFAULT '',
    comments text NOT NULL DEFAULT '',
    assigned_to text NOT NULL DEFAULT '',
    registration_date date,
    created_by text NOT NULL DEFAULT '',
    updated_by text NOT NULL DEFAULT '',
    import_batch text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE UNIQUE INDEX IF NOT EXISTS contacts_code_idx ON propdesk.contacts (client_code);
  CREATE INDEX IF NOT EXISTS contacts_created_idx ON propdesk.contacts (created_at DESC, id);
  CREATE INDEX IF NOT EXISTS contacts_mobile_idx ON propdesk.contacts (mobile);
  CREATE INDEX IF NOT EXISTS contacts_import_batch_idx ON propdesk.contacts (import_batch);
  -- Soft delete: removed contacts are hidden but can be restored.
  ALTER TABLE propdesk.contacts ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
`;
