import type { Project } from "./types.js";

/**
 * Projects written to `server/data/projects.json` the first time the API runs
 * against an empty data directory — which is exactly what a fresh production
 * deploy looks like.
 *
 * Deliberately empty. This previously held nineteen demo projects with
 * Unsplash photography; left in place, a first boot in production would have
 * published all of them as though they were the studio's own work. The
 * exhibition renders its own empty state until real projects are added
 * through the admin CMS.
 */
export const SEED_PROJECTS: Project[] = [];
