// Contacts directory: shared types and validation (used by the API and the UI).

export const CONTACT_FIELDS = [
  "displayName", "firstName", "lastName", "designation", "company",
  "mobile", "altMobile", "officePhone", "otherPhone",
  "email", "officeEmail", "altEmail",
  "area", "city", "state", "country",
  "sourceChannel", "assignedTo", "comments", "registrationDate",
] as const;
export type ContactField = (typeof CONTACT_FIELDS)[number];

/** All fields are text; registrationDate is "YYYY-MM-DD" or "". */
export type ContactInput = Record<ContactField, string>;

export type ContactRecord = ContactInput & {
  id: string;
  clientCode: string;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
};

export type ContactListResponse = {
  items: ContactRecord[];
  total: number;
  page: number;
  pageSize: number;
  options: { assignees: string[]; sources: string[] };
};

export const CONTACT_LABELS: Record<ContactField, string> = {
  displayName: "Client name",
  firstName: "First name",
  lastName: "Last name",
  designation: "Designation",
  company: "Company name",
  mobile: "Mobile no.",
  altMobile: "Alternative mobile",
  officePhone: "Office phone",
  otherPhone: "Other phone",
  email: "Email",
  officeEmail: "Office email",
  altEmail: "Alternative email",
  area: "Area",
  city: "City",
  state: "State",
  country: "Country",
  sourceChannel: "Source channel",
  assignedTo: "Assigned to",
  comments: "Comments",
  registrationDate: "Registration date",
};

export const EMPTY_CONTACT: ContactInput = Object.fromEntries(
  CONTACT_FIELDS.map((f) => [f, f === "country" ? "India" : ""]),
) as ContactInput;

const LIMITS: Partial<Record<ContactField, number>> = { comments: 4000 };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^[+\d][\d\s()-]{5,24}$/;

export function contactName(c: Pick<ContactInput, "displayName" | "firstName" | "lastName">) {
  return c.displayName || [c.firstName, c.lastName].filter(Boolean).join(" ") || "Unnamed contact";
}

export function validateContactInput(raw: unknown): { ok: true; value: ContactInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") return { ok: false, error: "Invalid contact." };
  const source = raw as Record<string, unknown>;
  const value = { ...EMPTY_CONTACT };
  for (const f of CONTACT_FIELDS) {
    const v = source[f];
    if (v !== undefined && v !== null && typeof v !== "string") return { ok: false, error: `${CONTACT_LABELS[f]} must be text.` };
    const text = (v ?? "").trim();
    if (text.length > (LIMITS[f] ?? 200)) return { ok: false, error: `${CONTACT_LABELS[f]} is too long.` };
    value[f] = text;
  }
  if (!value.displayName && !value.firstName) return { ok: false, error: "Client name or first name is required." };
  for (const f of ["email", "officeEmail", "altEmail"] as const) {
    if (value[f] && !EMAIL.test(value[f])) return { ok: false, error: `${CONTACT_LABELS[f]} is not a valid email.` };
  }
  for (const f of ["mobile", "altMobile"] as const) {
    if (value[f] && !PHONE.test(value[f])) return { ok: false, error: `${CONTACT_LABELS[f]} is not a valid phone number.` };
  }
  if (value.registrationDate && !/^\d{4}-\d{2}-\d{2}$/.test(value.registrationDate)) {
    return { ok: false, error: "Registration date must be a date." };
  }
  return { ok: true, value };
}
