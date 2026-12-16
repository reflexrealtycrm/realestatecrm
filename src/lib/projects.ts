export const FEATURED_PROJECTS = ["Nine Reflex", "Icon by Merx"] as const;
export type FeaturedProject = (typeof FEATURED_PROJECTS)[number];

const aliases: Record<FeaturedProject, readonly string[]> = {
  "Nine Reflex": ["nine reflex", "9 reflex"],
  "Icon by Merx": ["icon by merx", "icon by marks"],
};

export function matchesProject(projectsInterestedIn: string, project: FeaturedProject) {
  return projectsInterestedIn.split(/[,;|\n]+/).some((name) =>
    aliases[project].includes(name.trim().toLowerCase().replace(/\s+/g, " ")),
  );
}
