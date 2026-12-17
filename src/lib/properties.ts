// Property inventory types and rules shared by the API and the UI.

export const PROPERTY_CATEGORIES = ["Residential", "Commercial", "Agricultural"] as const;
export type PropertyCategory = (typeof PROPERTY_CATEGORIES)[number];

export const SUB_TYPES: Record<PropertyCategory, readonly string[]> = {
  Residential: ["Flat", "Villa", "Row Villa", "Independent House", "Penthouse", "Studio", "Plot"],
  Commercial: ["Office Space", "Shop", "Showroom", "Complete Building", "Basement", "Industrial Space", "Warehouse", "Plot"],
  Agricultural: ["Farm Land", "Farm House"],
};

export const PROPERTY_STATUSES = ["Active", "Inactive", "Sold", "Rented"] as const;
export type PropertyStatus = (typeof PROPERTY_STATUSES)[number];

export const PROPERTY_FOR = ["Sale", "Rent", "Both"] as const;
export type PropertyFor = (typeof PROPERTY_FOR)[number];

export function propertyStatusOptions(propertyFor: string) {
  return PROPERTY_STATUSES.filter((status) =>
    (status !== "Sold" || propertyFor !== "Rent") &&
    (status !== "Rented" || propertyFor !== "Sale"),
  );
}

export function normalizePropertyStatus(status: PropertyStatus, propertyFor: string) {
  if (status === "Sold" && propertyFor === "Rent") return "Rented";
  if (status === "Rented" && propertyFor === "Sale") return "Sold";
  return status;
}

export const GST_OPTIONS = ["Inclusive", "Exclusive"] as const;
export type GstOption = (typeof GST_OPTIONS)[number];

export const FACINGS = ["East", "West", "North", "South", "North-East", "North-West", "South-East", "South-West"] as const;
export const FURNISHINGS = ["Unfurnished", "Semi-Furnished", "Fully Furnished"] as const;
export const PARKING_OPTIONS = ["None", "Covered", "Open", "Covered + Open"] as const;
export const AREA_UNITS = ["Sq. Ft.", "Sq. Yd.", "Sq. M.", "Acre", "Guntha", "Hectare"] as const;

export const PROPERTY_VIEWS = ["all", "active", "inactive", "sold", "rented", "deleted"] as const;
export type PropertyView = (typeof PROPERTY_VIEWS)[number];

export const PAGE_SIZES = [10, 25, 50, 100] as const;

/** Fields staff can edit. Text fields are "" when empty; numbers and enums are null. */
export type PropertyInput = {
  // Basic
  propertyFor: PropertyFor | null;
  category: PropertyCategory | null;
  subType: string;
  title: string; // Property Name
  project: string; // Project Name
  status: PropertyStatus;
  assignedTo: string;
  // Size & layout
  bhk: number | null; // Total Bedrooms
  bathrooms: number | null;
  areaSqft: number | null; // Saleable / Built Up Area
  carpetAreaSqft: number | null;
  terraceArea: number | null;
  plotAreaUnit: string;
  floorNumber: string;
  totalFloors: number | null;
  wing: string;
  unitNumber: string;
  building: string; // Building / Plot
  furnishing: string;
  parking: string;
  carParkings: number | null;
  facing: string;
  // Price
  price: number | null; // Expected Price
  expectedRent: number | null;
  gst: GstOption | null;
  // Location
  street: string;
  locality: string;
  landmark: string;
  areaName: string; // "Area"
  city: string;
  state: string;
  country: string;
  location: string; // Full address (older imports keep their address here)
  // Owner & broker
  ownerId: string;
  ownerName: string;
  brokerId: string;
  brokerEmail: string;
  ownerMobile: string;
  ownerEmail: string;
  sourceChannel: string;
  brokerFirstName: string;
  brokerMobile: string;
  // Comments
  internalComments: string;
  description: string; // External comments (public)
};

export type PropertyRecord = PropertyInput & {
  id: string;
  assignedUserId: string | null;
  propertyCode: string;
  interestedLeadIds: string[];
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
  deletedAt: string | null;
};

export type PropertyAssignee = { id: string; name: string; email: string };
export type PropertySaveInput = PropertyInput & { assignedUserId?: string };

export type PropertyListResponse = {
  items: PropertyRecord[];
  total: number;
  page: number;
  pageSize: number;
  counts: {
    views: Record<PropertyView, number>;
    categories: Record<"all" | PropertyCategory, number>;
  };
  /** Distinct values for filter dropdowns. */
  options: { cities: string[]; assignees: string[] };
  staff?: PropertyAssignee[];
};

export const EMPTY_PROPERTY: PropertyInput = {
  propertyFor: "Sale",
  category: "Residential",
  subType: "Flat",
  title: "",
  project: "",
  status: "Active",
  assignedTo: "",
  bhk: null,
  bathrooms: null,
  areaSqft: null,
  carpetAreaSqft: null,
  terraceArea: null,
  plotAreaUnit: "Sq. Ft.",
  floorNumber: "",
  totalFloors: null,
  wing: "",
  unitNumber: "",
  building: "",
  furnishing: "",
  parking: "",
  carParkings: null,
  facing: "",
  price: null,
  expectedRent: null,
  gst: "Inclusive",
  street: "",
  locality: "",
  landmark: "",
  areaName: "",
  city: "",
  state: "",
  country: "India",
  location: "",
  ownerId: "",
  ownerName: "",
  brokerId: "",
  brokerEmail: "",
  ownerMobile: "",
  ownerEmail: "",
  sourceChannel: "",
  brokerFirstName: "",
  brokerMobile: "",
  internalComments: "",
  description: "",
};

const TEXT_LIMITS = {
  subType: 60, title: 160, project: 160, assignedTo: 120,
  plotAreaUnit: 20, floorNumber: 20, wing: 40, unitNumber: 40, building: 120,
  furnishing: 40, parking: 40, facing: 20,
  street: 160, locality: 160, landmark: 160, areaName: 120, city: 80, state: 80, country: 80, location: 240,
  ownerId: 60, ownerName: 120, brokerId: 60, brokerEmail: 160, ownerMobile: 20, ownerEmail: 160, sourceChannel: 80, brokerFirstName: 80, brokerMobile: 20,
  internalComments: 2000, description: 2000,
} as const;
type TextKey = keyof typeof TEXT_LIMITS;

const LABELS: Record<string, string> = {
  price: "expected price", expectedRent: "expected rent", areaSqft: "saleable / built-up area",
  carpetAreaSqft: "carpet area", terraceArea: "terrace area", bhk: "total bedrooms", bathrooms: "total bathrooms",
  carParkings: "number of car parkings", totalFloors: "number of floors",
};

// Upper bounds block typos and integer overflow, not real values.
const NUMBER_RULES = {
  price: { max: 1e13, integer: true },
  expectedRent: { max: 1e11, integer: true },
  areaSqft: { max: 10_000_000, integer: true },
  carpetAreaSqft: { max: 10_000_000, integer: true },
  terraceArea: { max: 10_000_000, integer: true },
  bhk: { max: 50, integer: false },
  bathrooms: { max: 50, integer: true },
  carParkings: { max: 500, integer: true },
  totalFloors: { max: 300, integer: true },
} as const;
type NumberKey = keyof typeof NUMBER_RULES;

const PHONE = /^\+?[0-9 ()-]{6,20}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function optionalNumber(value: unknown, max: number, integer: boolean): number | null | undefined {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n < 0 || n > max) return undefined;
  return integer ? Math.round(n) : Math.round(n * 2) / 2;
}

function optionalEnum<T extends string>(value: unknown, allowed: readonly T[]): T | null | undefined {
  if (value === null || value === undefined || value === "") return null;
  return allowed.includes(value as T) ? (value as T) : undefined;
}

/** Validates untrusted input (request bodies, form state). Returns the cleaned value or an error message. */
export function validatePropertyInput(raw: unknown):
  | { ok: true; value: PropertyInput }
  | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") return { ok: false, error: "Invalid property." };
  const r = raw as Record<string, unknown>;

  const category = optionalEnum(r.category, PROPERTY_CATEGORIES);
  if (category === undefined) return { ok: false, error: "Choose a valid category." };
  const propertyFor = optionalEnum(r.propertyFor, PROPERTY_FOR);
  if (propertyFor === undefined) return { ok: false, error: "Choose Sale, Rent or Both." };
  const gst = optionalEnum(r.gst, GST_OPTIONS);
  if (gst === undefined) return { ok: false, error: "Choose a valid GST option." };
  if (!PROPERTY_STATUSES.includes(r.status as PropertyStatus)) return { ok: false, error: "Choose a valid status." };

  const text = {} as Record<TextKey, string>;
  for (const [key, limit] of Object.entries(TEXT_LIMITS) as [TextKey, number][]) {
    const value = r[key] ?? "";
    if (typeof value !== "string") return { ok: false, error: `Invalid ${key}.` };
    const trimmed = value.trim();
    if (trimmed.length > limit) return { ok: false, error: `${key} is too long (max ${limit} characters).` };
    text[key] = trimmed;
  }

  const numbers = {} as Record<NumberKey, number | null>;
  for (const [key, rule] of Object.entries(NUMBER_RULES) as [NumberKey, { max: number; integer: boolean }][]) {
    const n = optionalNumber(r[key], rule.max, rule.integer);
    if (n === undefined) return { ok: false, error: `Enter a valid ${LABELS[key] ?? key}.` };
    numbers[key] = n;
  }

  if (text.ownerMobile && !PHONE.test(text.ownerMobile)) return { ok: false, error: "Enter a valid owner mobile number." };
  if (text.brokerMobile && !PHONE.test(text.brokerMobile)) return { ok: false, error: "Enter a valid broker mobile number." };
  if (text.ownerEmail && !EMAIL.test(text.ownerEmail)) return { ok: false, error: "Enter a valid owner email." };
  if (!text.title && !text.location && !text.locality && !text.city) {
    return { ok: false, error: "Enter a property name or a location." };
  }

  return {
    ok: true,
    value: { ...text, ...numbers, category, propertyFor, gst, status: normalizePropertyStatus(r.status as PropertyStatus, propertyFor ?? "") },
  };
}

export function describeType(p: Pick<PropertyRecord, "category" | "subType" | "bhk">) {
  const parts = [p.category, p.subType].filter(Boolean).join(", ");
  const bhk = p.bhk ? `${p.bhk} BHK` : "";
  return [parts || "Unspecified", bhk].filter(Boolean).join(" · ");
}

/** Best location line: the structured fields if filled, otherwise the full address. */
export function describeLocation(p: Pick<PropertyRecord, "locality" | "areaName" | "city" | "location">) {
  const structured = [p.locality, p.areaName, p.city].filter(Boolean).join(", ");
  return structured || p.location;
}

export function formatArea(value: number | null, unit = "Sq. Ft.") {
  return value ? `${value.toLocaleString("en-IN")} ${unit || "Sq. Ft."}` : "—";
}
