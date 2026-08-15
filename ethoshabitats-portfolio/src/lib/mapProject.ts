import type { Project as PortfolioProject, ProjectBlock } from "@/data/projects";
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

/**
 * Keeps the CMS gallery's authored order — images *and* text blocks — instead
 * of throwing the text away. Falls back to the flat `images` array for
 * projects saved before galleries existed, and also tops up with `images`
 * when a gallery holds text blocks but no photo yet (a half-built project in
 * the admin live preview), so the slide still has something to show.
 */
function galleryBlocks(project: CmsProject): ProjectBlock[] {
  const imageBlocks: ProjectBlock[] = (project.images ?? []).map((img) => ({
    type: "image",
    url: img.url,
  }));

  const fromGallery: ProjectBlock[] = (project.gallery ?? []).map(
    (block: GalleryBlock) =>
      block.type === "text"
        ? {
            type: "text",
            heading: block.heading,
            content: block.content,
            align: block.align,
            size: block.size,
          }
        : { type: "image", url: block.url },
  );

  const blocks = fromGallery.length ? fromGallery : imageBlocks;
  if (blocks.some((b) => b.type === "image")) return blocks;
  return [...imageBlocks, ...blocks];
}

/** Maps CMS API projects into the portfolio slide shape without changing UI. */
export function mapCmsProjectToPortfolio(project: CmsProject): PortfolioProject {
  const mapped =
    CATEGORY_MAP[project.category] ??
    ({ mainCategory: "Architecture", subCategory: "Culture" } as const);

  const blocks = galleryBlocks(project);
  const images = blocks
    .filter((b): b is Extract<ProjectBlock, { type: "image" }> => b.type === "image")
    .map((b) => b.url);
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
    layout: project.layout,
    gallery,
    blocks,
    stats,
    latitude: coords?.lat,
    longitude: coords?.lng,
  };
}
