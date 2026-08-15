"use client";

import { useMemo, useState } from "react";
import ProjectSlide from "@/components/ProjectSlide";
import { mapCmsProjectToPortfolio } from "@/lib/mapProject";
import type { GalleryBlock, Project } from "@/types/cms";
import { panelStyle } from "../styles";

export interface ProjectPreviewProps {
  title: string;
  category: string;
  location: string;
  year?: string;
  area?: string;
  shortDescription: string;
  description: string;
  gallery: GalleryBlock[];
  coverImageUrl?: string;
  layout?: "default" | "reversed";
  categoryIconId?: string;
}

/**
 * 1x1 transparent GIF. Stands in when no image has been added yet so the card
 * renders an empty frame rather than a stock photo the project doesn't have —
 * `mapCmsProjectToPortfolio` otherwise substitutes a bundled placeholder.
 */
const NO_IMAGE =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

export default function ProjectPreview({
  title,
  category,
  location,
  year,
  area,
  shortDescription,
  description,
  gallery,
  coverImageUrl,
  layout,
}: ProjectPreviewProps) {
  const [expanded, setExpanded] = useState(false);

  const firstImage = gallery.find(
    (b): b is { type: "image"; url: string } => b.type === "image",
  )?.url;

  // Nothing typed and nothing uploaded yet — a brand new project. Showing a
  // fabricated card here (placeholder title, location, copy and a stock
  // photo) misrepresents what will actually be published, so the preview
  // stays empty until there is something real to preview.
  const hasContent = Boolean(
    title.trim() ||
      location.trim() ||
      shortDescription.trim() ||
      description.trim() ||
      year?.trim() ||
      area?.trim() ||
      coverImageUrl ||
      gallery.length,
  );

  const cmsProject: Project = useMemo(
    () => ({
      _id: "preview",
      // No invented values: whatever is blank in the form stays blank here.
      title: title.trim(),
      category,
      location: location.trim(),
      year: year?.trim() ? Number(year) : undefined,
      area: area?.trim() ? Number(area) : undefined,
      shortDescription: shortDescription.trim(),
      description: description.trim(),
      layout,
      gallery,
      images: gallery
        .filter((b): b is { type: "image"; url: string } => b.type === "image")
        .map((b) => ({ url: b.url })),
      coverImage: coverImageUrl || firstImage || NO_IMAGE,
      status: "draft",
    }),
    [
      title,
      category,
      location,
      year,
      area,
      shortDescription,
      description,
      gallery,
      coverImageUrl,
      firstImage,
      layout,
    ],
  );

  const portfolioProject = useMemo(
    () => mapCmsProjectToPortfolio(cmsProject),
    [cmsProject],
  );

  return (
    <div className="admin-preview" style={panelStyle()}>
      <div
        className="px-5 md:px-6 py-4 border-b flex flex-wrap items-end justify-between gap-3"
        style={{
          borderColor: "rgba(17,17,17,0.14)",
          backgroundColor: "rgba(255,255,255,0.35)",
        }}
      >
        <div>
          <p
            className="text-[10px] font-bold tracking-[0.2em] uppercase"
            style={{ color: "#8a7048" }}
          >
            Live preview
          </p>
          {hasContent && (
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed" style={{ color: "#333333" }}>
              Click the cover to open, drag sideways to browse, click the title
              or image to collapse.
            </p>
          )}
        </div>
        {hasContent && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="text-[10px] font-bold tracking-[0.18em] uppercase"
            style={{ color: "#111111" }}
          >
            {expanded ? "Collapse" : "Expand"}
          </button>
        )}
      </div>

      <div
        className="relative overflow-hidden py-4 md:py-6"
        style={{ backgroundColor: "rgba(255,255,255,0.28)" }}
        data-lenis-prevent
      >
        {hasContent ? (
          <ProjectSlide
            project={portfolioProject}
            isExpanded={expanded}
            hasAnyExpanded={expanded}
            onExpand={() => setExpanded(true)}
            onCollapse={() => setExpanded(false)}
            previewMode
          />
        ) : (
          <div
            className="mx-4 md:mx-8 border border-dashed px-6 py-14 text-center"
            style={{ borderColor: "rgba(17,17,17,0.2)" }}
          >
            <p className="text-sm" style={{ color: "#333333" }}>
              Your project card will appear here as you fill in the form.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
