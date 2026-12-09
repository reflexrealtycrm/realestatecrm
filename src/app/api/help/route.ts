import { MAX_QUESTION_LENGTH, type HelpListResponse } from "@/lib/help";
import { HELP_COLUMNS, toHelpQuestion, type HelpRow } from "@/server/help";
import { authorize, jsonError } from "@/server/properties";

const noStore = { "Cache-Control": "private, no-store" };
const LIST_LIMIT = 50;

/**
 * The caller's own questions, plus those they may answer: open questions, ones @sent to them,
 * or (for admins/subadmins) everything. Also the team list for @mentions.
 */
export async function GET(request: Request) {
  const access = await authorize(request, { mutation: false });
  if (access instanceof Response) return access;
  const mine = await access.pool.query<HelpRow>(
    `SELECT ${HELP_COLUMNS} FROM propdesk.help_questions WHERE asked_by_id = $1 ORDER BY created_at DESC LIMIT ${LIST_LIMIT}`,
    [access.userId],
  );
  const inbox = await access.pool.query<HelpRow>(
    `SELECT ${HELP_COLUMNS} FROM propdesk.help_questions
     WHERE asked_by_id <> $1 AND (assigned_to IS NULL OR assigned_to = $2 OR $3)
     ORDER BY (answer IS NULL) DESC, (assigned_to = $2) DESC NULLS LAST, created_at DESC LIMIT ${LIST_LIMIT}`,
    [access.userId, access.userName, access.isSenior],
  );
  const team = await access.pool.query<{ name: string }>(
    "SELECT DISTINCT name FROM propdesk_user WHERE id <> $1 ORDER BY name",
    [access.userId],
  );
  const body: HelpListResponse = {
    isSenior: access.isSenior,
    me: access.userName,
    team: team.rows.map((r) => r.name),
    mine: mine.rows.map(toHelpQuestion),
    inbox: inbox.rows.map(toHelpQuestion),
  };
  return Response.json(body, { headers: noStore });
}

/** Ask the team, or one teammate. Body: { question: string, assignedTo?: string }. */
export async function POST(request: Request) {
  const access = await authorize(request, { mutation: true });
  if (access instanceof Response) return access;
  const body = (await request.json().catch(() => null)) as { question?: unknown; assignedTo?: unknown } | null;
  const question = typeof body?.question === "string" ? body.question.trim() : "";
  if (!question || question.length > MAX_QUESTION_LENGTH) {
    return jsonError(`Write a question of up to ${MAX_QUESTION_LENGTH} characters.`, 400);
  }
  const assignedTo = typeof body?.assignedTo === "string" ? body.assignedTo.trim() : "";
  if (assignedTo) {
    const found = await access.pool.query("SELECT 1 FROM propdesk_user WHERE name = $1 AND id <> $2", [assignedTo, access.userId]);
    if (!found.rowCount) return jsonError(`No teammate named ${assignedTo}.`, 400);
  }
  const result = await access.pool.query<HelpRow>(
    `INSERT INTO propdesk.help_questions (asked_by_id, asked_by_name, question, assigned_to)
     VALUES ($1, $2, $3, $4) RETURNING ${HELP_COLUMNS}`,
    [access.userId, access.userName, question, assignedTo || null],
  );
  return Response.json(toHelpQuestion(result.rows[0]), { status: 201, headers: noStore });
}

/** The asker has read their answers: clears the unread dot. */
export async function PUT(request: Request) {
  const access = await authorize(request, { mutation: true });
  if (access instanceof Response) return access;
  await access.pool.query(
    "UPDATE propdesk.help_questions SET seen_at = now() WHERE asked_by_id = $1 AND answered_at IS NOT NULL",
    [access.userId],
  );
  return new Response(null, { status: 204 });
}
