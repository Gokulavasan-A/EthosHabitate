import type { Project as PortfolioProject } from "@/data/projects";
import { locationCoordinates } from "@/data/projects";
import type { GalleryBlock, Project as CmsProject } from "@/types/cms";

type MainCategory =
  | "Architecture"
  | "Interiors"
  | "Landscape"
  | "Planning"
  | "Products";

const CATEGORY_MAP: Record<
  string,
  { mainCategory: MainCategory; subCategory: string }
> = {
  Residential: { mainCategory: "Architecture", subCategory: "Residential" },
  Commercial: { mainCategory: "Architecture", subCategory: "Work" },
  Interior: { mainCategory: "Interiors", subCategory: "Workplace" },
  Interiors: { mainCategory: "Interiors", subCategory: "Workplace" },
  Landscape: { mainCategory: "Landscape", subCategory: "Parks" },
  Planning: { mainCategory: "Planning", subCategory: "Campus" },
  Products: { mainCategory: "Products", subCategory: "Furniture" },
  Architecture: { mainCategory: "Architecture", subCategory: "Culture" },
};

function galleryImageUrls(project: CmsProject): string[] {
  const fromGallery = (project.gallery ?? [])
    .filter((b): b is Extract<GalleryBlock, { type: "image" }> => b.type === "image")
    .map((b) => b.url);
  if (fromGallery.length) return fromGallery;
  return (project.images ?? []).map((img) => img.url);
}

/** Maps CMS API projects into the portfolio slide shape without changing UI. */
export function mapCmsProjectToPortfolio(project: CmsProject): PortfolioProject {
  const mapped =
    CATEGORY_MAP[project.category] ??
    ({ mainCategory: "Architecture", subCategory: "Culture" } as const);

  const images = galleryImageUrls(project);
  const mainImage = project.coverImage || images[0] || "/images/monolith_pavilion.jpg";
  const gallery = images.length ? images : [mainImage];
  const year = project.year != null ? String(project.year) : "";

  const stats: { label: string; value: string }[] = [];
  if (project.area != null) {
    stats.push({ label: "Site Area", value: `${project.area} m²` });
  }
  if (year) {
    stats.push({ label: "Year", value: year });
  }
  stats.push({ label: "Category", value: project.category });

  // Looks up coordinates by exact location string match. Only covers the
  // curated location list the fallback data also uses — a CMS project with
  // a location outside that set simply won't show the map slide, same as
  // before, but the common case (an address from the known set) now works.
  const coords = locationCoordinates[project.location];

  return {
    id: project._id,
    title: project.title,
    location: project.location,
    category: project.category,
    mainCategory: mapped.mainCategory,
    subCategory: mapped.subCategory,
    year,
    shortDescription: project.shortDescription,
    longDescription: project.description,
    mainImage,
    gallery,
    stats,
    latitude: coords?.lat,
    longitude: coords?.lng,
  };
}
