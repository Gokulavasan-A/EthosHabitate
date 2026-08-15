import type { ReactNode } from "react";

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

export const CATEGORY_ICON_LABELS: Record<CategoryIconId, string> = {
  home: "Home",
  building: "Building",
  interior: "Interior",
  landscape: "Landscape",
  grid: "Grid",
  layers: "Layers",
  compass: "Compass",
  tree: "Tree",
  door: "Door",
  columns: "Columns",
};

export const CATEGORY_ICONS: Record<CategoryIconId, ReactNode> = {
  home: <path d="M5 13 L13 6 L21 13 M7 12 V19 H19 V12" />,
  building: <path d="M9 20 V6 H17 V20 M11 9 H15 M11 12 H15 M11 15 H15" />,
  interior: (
    <path d="M7 8 V18 M7 18 H19 M19 8 V18 M9 13 H17 M9 13 V18 M17 13 V18" />
  ),
  landscape: <path d="M5 19 L11 10 L15 15 L18 11 L22 19 Z" />,
  grid: <path d="M5 5 H21 V21 H5 Z M12 5 V21 M5 12 H21" />,
  layers: <path d="M4 8 L13 4 L22 8 L13 12 Z M4 14 L13 18 L22 14" />,
  compass: (
    <path d="M13 4 L15 11 L22 13 L15 15 L13 22 L11 15 L4 13 L11 11 Z" />
  ),
  tree: <path d="M13 4 L16 12 H20 L14 16 L16 22 H10 L12 16 L6 12 H10 Z" />,
  door: <path d="M8 4 H20 V22 H8 Z M14 14 V18" />,
  columns: <path d="M6 6 H9 V20 H6 Z M11 4 H14 V20 H11 Z M16 6 H19 V20 H16 Z" />,
};

export function resolveCategoryIconId(id?: string): CategoryIconId {
  if (id && id in CATEGORY_ICONS) return id as CategoryIconId;
  return DEFAULT_CATEGORY_ICON_ID;
}
