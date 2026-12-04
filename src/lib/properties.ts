import { PROJECTS } from "./data";

export const PROPERTY_TYPES = ["Apartment", "Villa", "Plot", "Commercial"] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const PROPERTY_STATUSES = ["Available", "On Hold", "Booked", "Sold"] as const;
export type PropertyStatus = (typeof PROPERTY_STATUSES)[number];

export const FACINGS = ["East", "West", "North", "South", "North-East", "North-West", "South-East", "South-West"] as const;

export const AMENITIES = [
  "Parking",
  "Lift",
  "Power backup",
  "Gym",
  "Swimming pool",
  "Clubhouse",
  "Garden",
  "Security",
  "Kids play area",
] as const;

export type Property = {
  id: string;
  /** Short human code shown in the UI, e.g. "SKY-A-1203". */
  code: string;
  title: string;
  project: string;
  type: PropertyType;
  status: PropertyStatus;
  /** Bedrooms; 0 for plots and commercial units. */
  bhk: number;
  /** Carpet area for apartments/commercial, plot area for plots and villas (sq ft). */
  areaSqft: number;
  price: number;
  /** Tower / block and unit number, or plot number. */
  unit: string;
  floor: string;
  facing: string;
  location: string;
  amenities: string[];
  description: string;
  interestedLeadIds: string[];
  updatedAt: string;
};

export const STATUS_STYLES: Record<PropertyStatus, { dot: string; badge: string }> = {
  Available: { dot: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20" },
  "On Hold": { dot: "bg-amber-500", badge: "bg-amber-50 text-amber-700 ring-amber-600/20" },
  Booked: { dot: "bg-blue-500", badge: "bg-blue-50 text-blue-700 ring-blue-600/20" },
  Sold: { dot: "bg-slate-400", badge: "bg-slate-100 text-slate-600 ring-slate-500/20" },
};

/** Types that have bedrooms and floors. */
export function hasBedrooms(type: PropertyType) {
  return type === "Apartment" || type === "Villa";
}

export function describeSize(p: Pick<Property, "type" | "bhk" | "areaSqft">) {
  const area = `${p.areaSqft.toLocaleString("en-IN")} sq ft`;
  return hasBedrooms(p.type) && p.bhk > 0 ? `${p.bhk} BHK · ${area}` : area;
}

export function pricePerSqft(p: Pick<Property, "price" | "areaSqft">) {
  return p.areaSqft > 0 ? Math.round(p.price / p.areaSqft) : 0;
}

export const initialProperties: Property[] = [
  {
    id: "prop-1",
    code: "SKY-A-1203",
    title: "3 BHK with city view",
    project: PROJECTS[1],
    type: "Apartment",
    status: "Available",
    bhk: 3,
    areaSqft: 1240,
    price: 14_500_000,
    unit: "Tower A · 1203",
    floor: "12 of 22",
    facing: "East",
    location: "Baner, Pune",
    amenities: ["Parking", "Lift", "Gym", "Swimming pool", "Security"],
    description: "Corner unit with two balconies and an unobstructed city view.",
    interestedLeadIds: ["ER-1097", "ER-1094"],
    updatedAt: "2026-12-03",
  },
  {
    id: "prop-2",
    code: "GVR-B-0704",
    title: "2 BHK near the garden",
    project: PROJECTS[2],
    type: "Apartment",
    status: "On Hold",
    bhk: 2,
    areaSqft: 865,
    price: 8_900_000,
    unit: "Tower B · 704",
    floor: "7 of 18",
    facing: "North-East",
    location: "Ghodbunder Road, Thane",
    amenities: ["Parking", "Lift", "Garden", "Kids play area", "Security"],
    description: "Garden-facing unit, held for a buyer until the token is paid.",
    interestedLeadIds: ["ER-1096"],
    updatedAt: "2026-12-02",
  },
  {
    id: "prop-3",
    code: "LVH-1803",
    title: "Lake-facing 3 BHK",
    project: PROJECTS[3],
    type: "Apartment",
    status: "Booked",
    bhk: 3,
    areaSqft: 1420,
    price: 32_500_000,
    unit: "Unit 1803",
    floor: "18 of 30",
    facing: "West",
    location: "Powai, Mumbai",
    amenities: ["Parking", "Lift", "Gym", "Swimming pool", "Clubhouse", "Security"],
    description: "Premium lake view; booking token received.",
    interestedLeadIds: [],
    updatedAt: "2026-12-01",
  },
  {
    id: "prop-4",
    code: "PGV-V12",
    title: "4 BHK private villa",
    project: PROJECTS[4],
    type: "Villa",
    status: "Available",
    bhk: 4,
    areaSqft: 3200,
    price: 42_000_000,
    unit: "Villa 12",
    floor: "G + 2",
    facing: "North",
    location: "Lonavala",
    amenities: ["Parking", "Garden", "Swimming pool", "Power backup", "Security"],
    description: "Independent villa with a private pool and hill views.",
    interestedLeadIds: ["ER-1098"],
    updatedAt: "2026-12-03",
  },
  {
    id: "prop-5",
    code: "SHW-P-27",
    title: "Hill-view residential plot",
    project: PROJECTS[0],
    type: "Plot",
    status: "Available",
    bhk: 0,
    areaSqft: 2400,
    price: 6_600_000,
    unit: "Plot 27",
    floor: "",
    facing: "South-East",
    location: "Khandala",
    amenities: ["Security", "Garden"],
    description: "Clear-title plot inside a gated wellness community.",
    interestedLeadIds: [],
    updatedAt: "2026-11-29",
  },
  {
    id: "prop-6",
    code: "MOO-5-502",
    title: "Office space, 5th floor",
    project: PROJECTS[5],
    type: "Commercial",
    status: "Sold",
    bhk: 0,
    areaSqft: 1800,
    price: 54_000_000,
    unit: "Office 502",
    floor: "5 of 14",
    facing: "South",
    location: "BKC, Mumbai",
    amenities: ["Parking", "Lift", "Power backup", "Security"],
    description: "Fitted office, sold to an investor.",
    interestedLeadIds: [],
    updatedAt: "2026-11-27",
  },
];
