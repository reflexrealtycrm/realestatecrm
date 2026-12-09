// Indexes for the AI assistant's lookups (src/server/assistant-tools.ts), which filter with
// lower(column) = lower(value) and search text with ILIKE '%…%'. Idempotent: safe on every migrate.
export const SEARCH_INDEXES_SQL = `
  CREATE EXTENSION IF NOT EXISTS pg_trgm;

  CREATE INDEX IF NOT EXISTS properties_lower_filters_idx ON propdesk.properties
    (lower(status), lower(property_for), lower(category)) WHERE deleted_at IS NULL;
  CREATE INDEX IF NOT EXISTS properties_lower_city_idx ON propdesk.properties (lower(city)) WHERE deleted_at IS NULL;
  CREATE INDEX IF NOT EXISTS properties_search_trgm_idx ON propdesk.properties
    USING gin ((coalesce(title, '') || ' ' || coalesce(project, '') || ' ' || coalesce(locality, '') || ' ' || coalesce(building, '')) gin_trgm_ops)
    WHERE deleted_at IS NULL;

  CREATE INDEX IF NOT EXISTS requirements_lower_filters_idx ON propdesk.requirements
    (lower(purpose), lower(status), lower(category)) WHERE deleted_at IS NULL;
  CREATE INDEX IF NOT EXISTS requirements_lower_assigned_idx ON propdesk.requirements (lower(assigned_to)) WHERE deleted_at IS NULL;
  CREATE INDEX IF NOT EXISTS requirements_search_trgm_idx ON propdesk.requirements
    USING gin ((coalesce(client_name, '') || ' ' || coalesce(areas, '') || ' ' || coalesce(preferred_projects, '') || ' ' || coalesce(locality, '')) gin_trgm_ops)
    WHERE deleted_at IS NULL;

  CREATE INDEX IF NOT EXISTS contacts_lower_city_idx ON propdesk.contacts (lower(city)) WHERE deleted_at IS NULL;
  CREATE INDEX IF NOT EXISTS contacts_search_trgm_idx ON propdesk.contacts
    USING gin ((coalesce(display_name, '') || ' ' || coalesce(company, '')) gin_trgm_ops)
    WHERE deleted_at IS NULL;
`;
