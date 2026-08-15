export const MAIN_CATEGORIES = [
  "Architecture",
  "Interiors",
  "Landscape",
  "Planning",
  "Products",
] as const;

export type MainCategory = (typeof MAIN_CATEGORIES)[number];

export const subcategoriesMap: Record<MainCategory, string[]> = {
  Architecture: ["Culture", "Education", "Work", "Hospitality", "Residential", "Infrastructure", "Space", "Sports", "Health"],
  Interiors: ["Workplace", "Hospitality", "Residential", "Retail"],
  Landscape: ["Civic Spaces", "Parks", "Gardens", "Balconies & Terraces"],
  Planning: ["Campus", "City", "Region"],
  Products: ["Lighting", "Furniture", "Consumer Products", "Mobility", "Installations"],
};
