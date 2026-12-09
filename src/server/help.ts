import type { HelpQuestion } from "@/lib/help";

export type HelpRow = {
  id: string;
  asked_by_name: string;
  assigned_to: string | null;
  question: string;
  answer: string | null;
  answered_by: string | null;
  answered_at: Date | null;
  seen_at: Date | null;
  created_at: Date;
};

export const HELP_COLUMNS = "id, asked_by_name, assigned_to, question, answer, answered_by, answered_at, seen_at, created_at";

export function toHelpQuestion(row: HelpRow): HelpQuestion {
  return {
    id: row.id,
    askedBy: row.asked_by_name,
    assignedTo: row.assigned_to,
    question: row.question,
    answer: row.answer,
    answeredBy: row.answered_by,
    answeredAt: row.answered_at?.toISOString() ?? null,
    createdAt: row.created_at.toISOString(),
    unread: Boolean(row.answered_at && (!row.seen_at || row.seen_at < row.answered_at)),
  };
}
