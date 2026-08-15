export const CATEGORY_ICON_IDS = [
  "home",
  "building",
  "interior",
  "landscape",
  "grid",
  "layers",
  "compass",
  "tree",
  "door",
  "columns",
] as const;

export type CategoryIconId = (typeof CATEGORY_ICON_IDS)[number];

export const DEFAULT_CATEGORY_ICON_ID: CategoryIconId = "home";

const NAME_TO_ICON: Record<string, CategoryIconId> = {
  Residential: "home",
  Commercial: "building",
  Interior: "interior",
  Landscape: "landscape",
};

export function isValidIconId(id: string): id is CategoryIconId {
  return (CATEGORY_ICON_IDS as readonly string[]).includes(id);
}

export function resolveIconId(id?: string, categoryName?: string): CategoryIconId {
  if (id && isValidIconId(id)) return id;
  if (categoryName && NAME_TO_ICON[categoryName]) return NAME_TO_ICON[categoryName]!;
  return DEFAULT_CATEGORY_ICON_ID;
}
