"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import BlurImage from "./BlurImage";
import ImageLightbox from "./ImageLightbox";
import type { GalleryBlock, Project } from "@/types/cms";

export type ProjectLayout = "default" | "reversed";

export interface ProjectRowProps {
  project: Project;
  open: boolean;
  onToggle?: () => void;
  preview?: boolean;
  layout?: ProjectLayout;
  categoryIconId?: string;
}

function imageUrlsFromGallery(gallery: GalleryBlock[]): string[] {
  return gallery
    .filter((b): b is { type: "image"; url: string } => b.type === "image")
    .map((b) => b.url);
}

function imageIndexForBlock(
  gallery: GalleryBlock[],
  blockIndex: number,
): number {
  let count = 0;
  for (let i = 0; i < blockIndex; i++) {
    if (gallery[i]?.type === "image") count++;
  }
  return count;
}

function AccordionSection({
  label,
  children,
  defaultOpen = false,
}: {
  label: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bpv-accordion">
      <button
        type="button"
        className={`bpv-accordion__trigger ${open ? "bpv-accordion__trigger--open" : ""}`}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
      >
        <span>{label}</span>
        <span
          className={`bpv-accordion__arrow ${open ? "bpv-accordion__arrow--open" : ""}`}
        >
          +
        </span>
      </button>
      <div
        className={`bpv-accordion__content ${open ? "bpv-accordion__content--open" : ""}`}
      >
        {children}
      </div>
    </div>
  );
}

export default function ProjectRow({
  project,
  open,
  onToggle,
  preview = false,
}: ProjectRowProps) {
  const isOpen = preview || open;
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [showContent, setShowContent] = useState(isOpen);
  const viewRef = useRef<HTMLDivElement>(null);
  const itemRef = useRef<HTMLDivElement>(null);

  const dragging = useRef(false);
  const dragStartX = useRef(0);
  const dragStartSL = useRef(0);
  const didMove = useRef(false);

  const gallery =
    project.gallery?.length > 0
      ? project.gallery
      : project.images.map((img) => ({ type: "image" as const, url: img.url }));

  const imageUrls = imageUrlsFromGallery(gallery);
  const heroImage = gallery.find((b) => b.type === "image") as
    | { type: "image"; url: string }
    | undefined;
  const remainingGallery = heroImage
    ? gallery.slice(gallery.indexOf(heroImage) + 1)
    : gallery;

  useEffect(() => {
    const el = viewRef.current;
    const item = itemRef.current;
    if (!el || !item) return;

    if (open && !preview) {
      setShowContent(true);

      // Animate `el` (.bpv), not `item` (.bpv-item) — the scroll-squeeze
      // effect also drives transforms on .bpv-item, and competing GSAP
      // tweens on the same element can overwrite/kill each other's onComplete.
      gsap.fromTo(
        el,
        { scaleX: 0.92, scaleY: 0.88, opacity: 0.6 },
        {
          scaleX: 1,
          scaleY: 1,
          opacity: 1,
          duration: 0.9,
          ease: "elastic.out(1, 0.5)",
        },
      );

      const targets = el.querySelectorAll(".bpv__hero-col, .bpv__boxes > *");
      gsap.fromTo(
        targets,
        { x: 24, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.6,
          ease: "power3.out",
          stagger: 0.07,
          delay: 0.2,
        },
      );
    }

    if (!open && !preview) {
      gsap.to(el, {
        scaleX: 0.94,
        scaleY: 0.9,
        opacity: 0.5,
        duration: 0.35,
        ease: "power3.in",
        onComplete: () => {
          gsap.to(el, {
            scaleX: 1,
            scaleY: 1,
            opacity: 1,
            duration: 0.5,
            ease: "back.out(1.7)",
          });
          setShowContent(false);
          setLightboxIndex(null);
          if (el) el.scrollLeft = 0;
        },
      });
    }
  }, [open, preview]);

  useEffect(() => {
    const el = viewRef.current;
    if (!showContent || !el) return;

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 2) return;
      e.preventDefault();
      gsap.to(el, {
        scrollLeft: el.scrollLeft + e.deltaY * 2,
        duration: 0.6,
        ease: "power2.out",
        overwrite: true,
      });
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [showContent]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!showContent) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragging.current = true;
    didMove.current = false;
    dragStartX.current = e.clientX;
    dragStartSL.current = viewRef.current!.scrollLeft;
    if (viewRef.current) viewRef.current.style.cursor = "grabbing";
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    const dx = dragStartX.current - e.clientX;
    if (Math.abs(dx) > 4) didMove.current = true;
    if (viewRef.current) viewRef.current.scrollLeft = dragStartSL.current + dx;
  };

  const handlePointerUp = () => {
    if (!dragging.current) return;
    dragging.current = false;
    if (viewRef.current) viewRef.current.style.cursor = "";
  };

  return (
    <>
      {/* Per-item wrapper — matches BIG.dk: flex origin-top max-lg:mx-[5vw] max-lg:justify-center lg:block lg:py-24 */}
      <div className="bpv-item" ref={itemRef}>
        <div
          ref={viewRef}
          className={`bpv ${showContent ? "bpv--open" : ""}`}
          style={
            showContent
              ? {
                  willChange: "height",
                  transform: "translate3d(0, 0, 0)",
                  transition: "height 0s ease",
                  height: "60vh",
                  justifyContent: "flex-start",
                }
              : undefined
          }
          data-lenis-prevent={showContent || undefined}
          onClick={!isOpen && !preview ? onToggle : undefined}
          onPointerDown={showContent ? handlePointerDown : undefined}
          onPointerMove={showContent ? handlePointerMove : undefined}
          onPointerUp={showContent ? handlePointerUp : undefined}
          onPointerLeave={showContent ? handlePointerUp : undefined}
        >
          {/* Spacer — pushes hero toward center on desktop expanded */}
          {showContent && <div className="bpv__spacer" />}

          {/* Hero column: image + title block */}
          <div className="bpv__hero-col">
            {heroImage && (
              <div
                className="bpv__image"
                onClick={
                  showContent
                    ? () => {
                        if (!didMove.current) setLightboxIndex(0);
                      }
                    : undefined
                }
              >
                <BlurImage
                  src={heroImage.url}
                  alt={project.title}
                  className="h-full"
                  imgClassName="pointer-events-none select-none"
                />
              </div>
            )}

            {/* Title block — below image mobile, absolute-left md+ */}
            <div className="bpv__title-block">
              {/* Icon */}
              <div className="bpv__icon">{project.title.charAt(0)}</div>

              {/* Text — ml-[14px] mobile, mt-[18px]/mt-[24px] desktop */}
              <div className="bpv__text">
                <h3 className="bpv__name">{project.title}</h3>
                <p className="bpv__location">{project.location}</p>
              </div>

              {/* Meta fields — mt-4 flex gap-4 mobile, md:mt-10 md:flex-col md:text-right */}
              {showContent && (
                <div className="bpv__meta">
                  {project.year && (
                    <div className="bpv__meta-field">
                      <span className="bpv__meta-label">Year</span>
                      <p className="bpv__meta-value">{project.year}</p>
                    </div>
                  )}
                  <div className="bpv__meta-field">
                    <span className="bpv__meta-label">Typology</span>
                    <p className="bpv__meta-value">{project.category}</p>
                  </div>
                  {project.area && (
                    <div className="bpv__meta-field">
                      <span className="bpv__meta-label">Size m²</span>
                      <p className="bpv__meta-value">{project.area}</p>
                    </div>
                  )}
                  <div className="bpv__meta-field">
                    <span className="bpv__meta-label">Status</span>
                    <p className="bpv__meta-value">Completed</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Gallery content — expanded only */}
          {showContent && (
            <div className="bpv__boxes">
              {/* Close button */}
              {!preview && (
                <button
                  type="button"
                  className="bpv__close"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggle?.();
                  }}
                  aria-label="Close project"
                >
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 12 12"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  >
                    <line x1="1" y1="1" x2="11" y2="11" />
                    <line x1="11" y1="1" x2="1" y2="11" />
                  </svg>
                </button>
              )}

              {/* Info panel — 290px */}
              <div className="bpv__info">
                {(project.description || project.shortDescription) && (
                  <AccordionSection label="Description" defaultOpen>
                    <p className="bpv__desc">
                      {project.description || project.shortDescription}
                    </p>
                  </AccordionSection>
                )}
                <AccordionSection label="Details">
                  <dl className="bpv__details">
                    <dt>Location</dt>
                    <dd>{project.location}</dd>
                    {project.year && (
                      <>
                        <dt>Year</dt>
                        <dd>{project.year}</dd>
                      </>
                    )}
                    <dt>Category</dt>
                    <dd>{project.category}</dd>
                    {project.area && (
                      <>
                        <dt>Area</dt>
                        <dd>{project.area} m²</dd>
                      </>
                    )}
                  </dl>
                </AccordionSection>
              </div>

              {/* Gallery slides */}
              {remainingGallery.map((block, i) => (
                <div
                  key={`${block.type}-${i}`}
                  className="bpv__slide"
                  onClick={() => {
                    if (!didMove.current && block.type === "image") {
                      setLightboxIndex(
                        imageIndexForBlock(gallery, gallery.indexOf(block)),
                      );
                    }
                  }}
                >
                  {block.type === "image" ? (
                    <BlurImage
                      src={block.url}
                      alt={`${project.title} ${i + 2}`}
                      className="bpv__slide-img"
                      imgClassName="select-none pointer-events-none"
                    />
                  ) : (
                    <div className="bpv__slide-text">
                      <p>{block.content}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {lightboxIndex !== null && imageUrls.length > 0 && (
        <ImageLightbox
          images={imageUrls}
          index={lightboxIndex}
          alt={project.title}
          onClose={() => setLightboxIndex(null)}
          onIndexChange={setLightboxIndex}
        />
      )}
    </>
  );
}
