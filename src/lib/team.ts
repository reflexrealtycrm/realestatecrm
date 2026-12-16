export const TEAM_NAMES = ["Nine Reflex", "Icon by Merx", "SoBo Luxury"] as const;
export type TeamName = (typeof TEAM_NAMES)[number];
export type StaffTeam = { name: string; team: TeamName };

export function isTeamName(value: unknown): value is TeamName {
  return TEAM_NAMES.some((team) => team === value);
}

export const STAFF_ROLE_OPTIONS = ["sales", "manager", "subadmin", "admin"] as const;
export type StaffRoleName = (typeof STAFF_ROLE_OPTIONS)[number];

export const ROLE_LABELS: Record<StaffRoleName, string> = {
  sales: "Sales",
  manager: "Manager",
  subadmin: "Sub-admin",
  admin: "Admin",
};

export type TeamMember = { id: string; name: string; email: string; role: StaffRoleName; team: TeamName | null; createdAt: string };

export type TeamResponse = {
  me: { name: string; email: string; role: StaffRoleName };
  /** Whether the caller may see the team and add people (admin or subadmin). */
  canManage: boolean;
  /** Roles the caller may give to a new account. */
  assignableRoles: StaffRoleName[];
  members: TeamMember[];
};

/** Admins can create any role; sub-admins only sales and managers. */
export function assignableRolesFor(role: string): StaffRoleName[] {
  if (role === "admin") return [...STAFF_ROLE_OPTIONS];
  if (role === "subadmin") return ["sales", "manager"];
  return [];
}
