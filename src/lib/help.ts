export type HelpQuestion = {
  id: string;
  askedBy: string;
  /** Teammate the question was sent to with @name; null means anyone on the team. */
  assignedTo: string | null;
  question: string;
  answer: string | null;
  answeredBy: string | null;
  answeredAt: string | null;
  createdAt: string;
  /** True for the asker when the answer arrived after they last looked. */
  unread: boolean;
};

export type HelpListResponse = {
  isSenior: boolean;
  /** The signed-in user's name. */
  me: string;
  /** Other staff names, for @mentions. */
  team: string[];
  mine: HelpQuestion[];
  /** Questions the caller may answer (open to all, or sent to them), unanswered first. Seniors see all. */
  inbox: HelpQuestion[];
};

export const MAX_QUESTION_LENGTH = 2000;
export const MAX_ANSWER_LENGTH = 4000;

type FaqEntry = { keywords: string[]; answer: string };

/** Built-in CRM guide the bot answers from. Matching is by keyword, so keep keywords lowercase. */
const FAQ: FaqEntry[] = [
  { keywords: ["add lead", "new lead", "create lead"], answer: "Open Leads and click the red “Add Leads” button at the top right. Fill in the name, phone and source, then save." },
  { keywords: ["no lead", "empty", "can't see lead", "cannot see lead", "leads missing", "no data"], answer: "Sales staff only see leads assigned to them. If your list is empty, ask an admin to assign leads to you, or check that no filter (stage, owner, source) is switched on." },
  { keywords: ["assign", "owner", "transfer lead", "reassign"], answer: "Managers and admins can change a lead’s owner: open the lead, or select several in the table view and use the bulk owner change." },
  { keywords: ["stage", "move lead", "kanban", "pipeline"], answer: "Drag a lead card to another column on the Kanban board. Some stages ask for a reason before the move is saved." },
  { keywords: ["site visit", "visit"], answer: "Open the lead, go to the Site Visits tab and schedule the visit with a date and time. Completed visits move the lead forward." },
  { keywords: ["note", "comment"], answer: "Open the lead and use the Notes tab to add a note. Notes are visible to everyone who can see the lead." },
  { keywords: ["follow up", "follow-up", "overdue", "reminder"], answer: "Use the “Overdue Follow-ups” saved view on Leads, or the Today’s follow-up filter, to see who needs a call." },
  { keywords: ["export", "download", "csv", "excel"], answer: "Managers and admins can export from Leads, Contacts, Properties and Requirements with the Export button. Exports download as CSV, which opens in Excel." },
  { keywords: ["property", "listing", "inventory"], answer: "Go to Properties to add or edit a listing. Use the filters at the top to search by type, BHK, area or status." },
  { keywords: ["requirement", "client wants", "enquiry"], answer: "Requirements records what a client wants to buy or rent. Add one from the Requirements page, or from a contact’s page." },
  { keywords: ["contact", "client details", "phone number"], answer: "Contacts holds every client’s details. Open a contact to see their leads and requirements together." },
  { keywords: ["password", "login", "log in", "sign in"], answer: "Passwords are set by an admin. If you can’t sign in, ask an admin or subadmin to reset your account." },
  { keywords: ["task"], answer: "Open Tasks from the sidebar to see and complete your tasks for the day." },
];

/** Best guide answer for a question, or null when nothing fits well enough. */
export function findFaqAnswer(question: string): string | null {
  const text = question.toLowerCase();
  let best: { score: number; answer: string } | null = null;
  for (const entry of FAQ) {
    const score = entry.keywords.reduce((sum, k) => (text.includes(k) ? sum + k.length : sum), 0);
    if (score > 0 && (!best || score > best.score)) best = { score, answer: entry.answer };
  }
  return best?.answer ?? null;
}
