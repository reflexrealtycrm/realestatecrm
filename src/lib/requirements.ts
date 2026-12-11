export type RequirementRecord = {
  id: string;
  enquiryCode: string;
  purpose: "Buy" | "Rent";
  category: "Residential" | "Commercial";
  propertyType: string;
  clientName: string;
  mobile: string;
  altMobile: string;
  email: string;
  contactCode: string;
  beds: string;
  budgetMin: number | null;
  budgetMax: number | null;
  areaMin: number | null;
  areaMax: number | null;
  areas: string;
  locality: string;
  city: string;
  preferredProjects: string;
  furniture: string;
  stage: string;
  status: string;
  assignedTo: string;
  source: string;
  comments: string;
  createdAt: string;
  updatedAt: string;
};

export type RequirementListResponse = {
  items: RequirementRecord[];
  total: number;
  page: number;
  pageSize: number;
  options: { assignees: string[]; statuses: string[] };
};

/** "₹1.25 Cr", "₹85 L", "₹45,000". */
export function formatRupees(n: number | null) {
  if (n == null) return "";
  if (n >= 1e7) return `₹${+(n / 1e7).toFixed(2)} Cr`;
  if (n >= 1e5) return `₹${+(n / 1e5).toFixed(2)} L`;
  return `₹${n.toLocaleString("en-IN")}`;
}

export function formatBudget(r: Pick<RequirementRecord, "budgetMin" | "budgetMax" | "purpose">) {
  const lo = formatRupees(r.budgetMin);
  const hi = formatRupees(r.budgetMax);
  const range = lo && hi ? `${lo} – ${hi}` : hi ? `up to ${hi}` : lo ? `from ${lo}` : "";
  return range && r.purpose === "Rent" ? `${range} /month` : range;
}

export const REQUIREMENT_STATUSES = ["Active", "InActive", "Won", "Dead"] as const;

/** Fields staff can add or edit. Budgets are whole rupees or null. */
export type RequirementInput = {
  purpose: "Buy" | "Rent";
  category: "Residential" | "Commercial";
  propertyType: string;
  clientName: string;
  mobile: string;
  email: string;
  contactCode: string;
  beds: string;
  budgetMin: number | null;
  budgetMax: number | null;
  areas: string;
  city: string;
  status: string;
  assignedTo: string;
  source: string;
  comments: string;
};

export const EMPTY_REQUIREMENT: RequirementInput = {
  purpose: "Buy",
  category: "Residential",
  propertyType: "Flat / Apartment",
  clientName: "",
  mobile: "",
  email: "",
  contactCode: "",
  beds: "",
  budgetMin: null,
  budgetMax: null,
  areas: "",
  city: "Mumbai",
  status: "Active",
  assignedTo: "",
  source: "",
  comments: "",
};

const TEXT_LIMITS = {
  propertyType: 60, clientName: 120, mobile: 40, email: 160, contactCode: 40, beds: 40,
  areas: 1000, city: 80, assignedTo: 1000, source: 80, comments: 4000,
} as const;

export function validateRequirementInput(raw: unknown): { ok: true; value: RequirementInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") return { ok: false, error: "Invalid requirement." };
  const r = raw as Record<string, unknown>;
  const value: RequirementInput = { ...EMPTY_REQUIREMENT };
  for (const [key, max] of Object.entries(TEXT_LIMITS) as [keyof typeof TEXT_LIMITS, number][]) {
    const v = r[key];
    if (v != null && typeof v !== "string") return { ok: false, error: `Invalid ${key}.` };
    value[key] = (v ?? "").trim().slice(0, max);
  }
  if (r.purpose !== "Buy" && r.purpose !== "Rent") return { ok: false, error: "Choose Buy or Rent." };
  if (r.category !== "Residential" && r.category !== "Commercial") return { ok: false, error: "Choose a category." };
  value.purpose = r.purpose;
  value.category = r.category;
  if (typeof r.status !== "string" || !(REQUIREMENT_STATUSES as readonly string[]).includes(r.status)) {
    return { ok: false, error: "Choose a valid status." };
  }
  value.status = r.status;
  for (const key of ["budgetMin", "budgetMax"] as const) {
    const v = r[key];
    if (v == null || v === "") { value[key] = null; continue; }
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v >= 1e11) return { ok: false, error: "Enter a valid budget." };
    value[key] = Math.round(v);
  }
  if (value.budgetMin != null && value.budgetMax != null && value.budgetMin > value.budgetMax) {
    return { ok: false, error: "Minimum budget is higher than maximum." };
  }
  if (!value.clientName) return { ok: false, error: "Enter the client's name." };
  if (value.mobile && !/^\+?[\d\s-]{7,20}$/.test(value.mobile)) return { ok: false, error: "Enter a valid mobile number." };
  if (value.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)) return { ok: false, error: "Enter a valid email." };
  if (value.contactCode && !/^[\w-]{1,40}$/.test(value.contactCode)) return { ok: false, error: "Invalid contact code." };
  return { ok: true, value };
}
