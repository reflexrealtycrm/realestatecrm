import { MAX_ANSWER_LENGTH } from "@/lib/help";
import { HELP_COLUMNS, toHelpQuestion, type HelpRow } from "@/server/help";
import { authorize, jsonError } from "@/server/properties";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Answer a question: open questions by anyone, @sent ones by that teammate (or an admin/subadmin).
 * Editing an existing answer is limited to whoever wrote it, or an admin/subadmin. Body: { answer: string }.
 */
export async function PATCH(request: Request, context: RouteContext<"/api/help/[id]">) {
  const access = await authorize(request, { mutation: true });
  if (access instanceof Response) return access;
  const { id } = await context.params;
  if (!UUID.test(id)) return jsonError("Question not found", 404);
  const body = (await request.json().catch(() => null)) as { answer?: unknown } | null;
  const answer = typeof body?.answer === "string" ? body.answer.trim() : "";
  if (!answer || answer.length > MAX_ANSWER_LENGTH) {
    return jsonError(`Write an answer of up to ${MAX_ANSWER_LENGTH} characters.`, 400);
  }
  const result = await access.pool.query<HelpRow>(
    `UPDATE propdesk.help_questions SET answer = $2, answered_by = $3, answered_at = now()
     WHERE id = $1 AND ($4 OR ((assigned_to IS NULL OR assigned_to = $3) AND (answer IS NULL OR answered_by = $3)))
     RETURNING ${HELP_COLUMNS}`,
    [id, answer, access.userName, access.isSenior],
  );
  if (!result.rowCount) {
    const exists = await access.pool.query("SELECT 1 FROM propdesk.help_questions WHERE id = $1", [id]);
    return exists.rowCount
      ? jsonError("You can't answer this one: it was sent to someone else or already answered.", 403)
      : jsonError("Question not found", 404);
  }
  return Response.json(toHelpQuestion(result.rows[0]), { headers: { "Cache-Control": "private, no-store" } });
}
