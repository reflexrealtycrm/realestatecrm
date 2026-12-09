// Deleted leads are kept here so they can be restored from Settings → Recycle Bin.
// Leads live in one JSONB list, so a deleted lead is copied out whole. Idempotent.
export const RECYCLE_BIN_SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS propdesk.deleted_leads (
    id text PRIMARY KEY,
    record jsonb NOT NULL,
    lead_name text NOT NULL,
    owner text,
    deleted_by_id text NOT NULL,
    deleted_by_name text NOT NULL,
    deleted_by_role text,
    deleted_at timestamptz NOT NULL DEFAULT now(),
    -- Set when an admin/subadmin dismisses the alert for a delete made by sales staff.
    reviewed_at timestamptz
  );
  CREATE INDEX IF NOT EXISTS deleted_leads_recent_idx ON propdesk.deleted_leads (deleted_at DESC);
  CREATE INDEX IF NOT EXISTS deleted_leads_alert_idx ON propdesk.deleted_leads (deleted_at DESC)
    WHERE reviewed_at IS NULL AND deleted_by_role = 'sales';
`;
