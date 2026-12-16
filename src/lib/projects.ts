import type { Lead } from "./data";

export const FEATURED_PROJECTS = ["Nine Reflex", "Icon by Merx"] as const;
export type FeaturedProject = (typeof FEATURED_PROJECTS)[number];

const aliases: Record<FeaturedProject, readonly string[]> = {
  "Nine Reflex": ["ninereflex", "9reflex"],
  "Icon by Merx": ["iconbymerx", "iconbymarks"],
};

function matchesProjectName(name: string, project: FeaturedProject) {
  return aliases[project].includes(name.toLowerCase().replace(/[\s.-]+/g, ""));
}

type ProjectLead = Pick<Lead, "id" | "projectsInterestedIn" | "subSource" | "owner">;

export function importedProject(lead: ProjectLead) {
  // The Leadrat export stored project labels in sub-source or assigned-to.
  if (!lead.id.startsWith("LR-")) return undefined;
  return FEATURED_PROJECTS.find((name) => matchesProjectName(lead.subSource ?? "", name))
    ?? FEATURED_PROJECTS.find((name) => matchesProjectName(lead.owner, name));
}

export function matchesProject(lead: ProjectLead, project: FeaturedProject) {
  const projects = lead.projectsInterestedIn?.trim();
  if (projects) {
    return projects.split(/[,;|\n]+/).some((name) => matchesProjectName(name, project));
  }

  return importedProject(lead) === project;
}
