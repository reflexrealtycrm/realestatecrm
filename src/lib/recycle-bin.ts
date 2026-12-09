export const BIN_TYPES = ["lead", "property", "contact", "requirement"] as const;
export type BinType = (typeof BIN_TYPES)[number];

export const BIN_TYPE_LABELS: Record<BinType, string> = {
  lead: "Lead",
  property: "Property",
  contact: "Contact",
  requirement: "Requirement",
};

export type BinItem = {
  type: BinType;
  id: string;
  name: string;
  deletedBy: string;
  deletedAt: string;
};

export type DeleteAlert = {
  id: string;
  leadName: string;
  owner: string | null;
  deletedBy: string;
  deletedAt: string;
};
