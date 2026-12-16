export const TEAM_SCHEMA_SQL = `
  ALTER TABLE propdesk_user
    ADD COLUMN IF NOT EXISTS team text
    CHECK (team IN ('Nine Reflex', 'Icon by Merx', 'SoBo Luxury'));
`;
