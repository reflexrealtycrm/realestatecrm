// Help-bot questions: staff ask, an admin or subadmin answers. Idempotent: safe on every migrate.
export const HELP_SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS propdesk.help_questions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    asked_by_id text NOT NULL,
    asked_by_name text NOT NULL,
    question text NOT NULL CHECK (char_length(question) BETWEEN 1 AND 2000),
    answer text CHECK (answer IS NULL OR char_length(answer) BETWEEN 1 AND 4000),
    answered_by text,
    answered_at timestamptz,
    -- When the asker last opened their answers; drives the unread dot on the bot button.
    seen_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS help_questions_asker_idx ON propdesk.help_questions (asked_by_id, created_at DESC);
  -- Set when the asker @mentions a teammate: only they, the asker and admins/subadmins see it.
  ALTER TABLE propdesk.help_questions ADD COLUMN IF NOT EXISTS assigned_to text;
  CREATE INDEX IF NOT EXISTS help_questions_open_idx ON propdesk.help_questions (created_at DESC) WHERE answer IS NULL;
`;
