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
