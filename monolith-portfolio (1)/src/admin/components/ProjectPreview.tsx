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
}: ProjectPreviewProps) {
  const [expanded, setExpanded] = useState(false);

  const cmsProject: Project = useMemo(
    () => ({
      _id: "preview",
      title: title.trim() || "Untitled project",
      category: category || "Architecture",
      location: location.trim() || "Location TBD",
      year: year?.trim() ? Number(year) : undefined,
      area: area?.trim() ? Number(area) : undefined,
      shortDescription:
        shortDescription.trim() ||
        "Short description appears here as a teaser on the exhibition.",
      description:
        description.trim() ||
        shortDescription.trim() ||
        "Your full project narrative will appear in the expanded concept slide.",
      gallery,
      images: gallery
        .filter((b): b is { type: "image"; url: string } => b.type === "image")
        .map((b) => ({ url: b.url })),
      coverImage:
        coverImageUrl ||
        gallery.find((b): b is { type: "image"; url: string } => b.type === "image")
          ?.url ||
        "/images/monolith_pavilion.jpg",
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
    ],
  );

  const portfolioProject = useMemo(
    () => mapCmsProjectToPortfolio(cmsProject),
    [cmsProject],
  );

  return (
    <div style={panelStyle()}>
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
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed" style={{ color: "#333333" }}>
            Same expand / drag film-roll as the public exhibition. Click the
            cover to open, drag sideways to browse, click the title or image to
            collapse.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="text-[10px] font-bold tracking-[0.18em] uppercase"
          style={{ color: "#111111" }}
        >
          {expanded ? "Collapse" : "Expand"}
        </button>
      </div>

      <div
        className="relative overflow-hidden py-4 md:py-6"
        style={{ backgroundColor: "rgba(255,255,255,0.28)" }}
        data-lenis-prevent
      >
        <ProjectSlide
          project={portfolioProject}
          isExpanded={expanded}
          hasAnyExpanded={expanded}
          onExpand={() => setExpanded(true)}
          onCollapse={() => setExpanded(false)}
          previewMode
        />
      </div>
    </div>
  );
}
