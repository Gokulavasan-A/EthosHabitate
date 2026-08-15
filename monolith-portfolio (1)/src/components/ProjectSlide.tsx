"use client";

import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { Project } from "@/data/projects";
import Image from "next/image";
import { ArrowUpRight, X, ArrowLeft, ArrowRight } from "lucide-react";
import gsap from "gsap";
import ProjectMap from "./ProjectMap";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

const dec2dms = (val: number, isLat: boolean) => {
  const dir = val < 0 ? (isLat ? "S" : "W") : (isLat ? "N" : "E");
  const absVal = Math.abs(val);
  const deg = Math.floor(absVal);
  const min = Math.floor((absVal - deg) * 60);
  const sec = Math.round(((absVal - deg) * 60 - min) * 60);
  return `${deg}° ${min}' ${sec}" ${dir}`;
};

interface ProjectSlideProps {
  project: Project;
  isExpanded: boolean;
  hasAnyExpanded: boolean;
  onExpand: () => void;
  onCollapse: () => void;
  /** Admin live-preview: same UI, but no page scroll hijack / safer images */
  previewMode?: boolean;
  /**
   * The list's current zoom-out factor (e.g. 0.752 on desktop, 1 otherwise).
   * An expanded card counter-scales itself by 1/ambientScale so it renders
   * at true full size instead of inheriting the list's persistent zoom-out.
   */
  ambientScale?: number;
  /** Position in the displayed list — alternates the collapsed card's image/text side. */
  index?: number;
}

function isBlobOrDataUrl(src: string) {
  return src.startsWith("blob:") || src.startsWith("data:");
}

export default function ProjectSlide({
  project,
  isExpanded,
  hasAnyExpanded,
  onExpand,
  onCollapse,
  previewMode = false,
  ambientScale = 1,
  index = 0,
}: ProjectSlideProps) {
  const isReversed = index % 2 === 1;
  const trackRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const firstRect = useRef<{ rect: DOMRect; scrollX: number; scrollY: number } | null>(null);
  const titleFirstRect = useRef<{ rect: DOMRect; scrollX: number; scrollY: number } | null>(null);
  const expandedTitleRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const scrollLeft = useRef(0);

  const [isShrunk, setIsShrunk] = useState(false);
  const isInitiallyExpanded = useRef(false);
  const ignoreScrollRef = useRef(false);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isExpanded) {
      isInitiallyExpanded.current = false;
      setIsShrunk(false);
      ignoreScrollRef.current = false;
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
      return;
    }

    const timer = setTimeout(() => {
      isInitiallyExpanded.current = true;
    }, 1650);

    return () => {
      clearTimeout(timer);
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    };
  }, [isExpanded]);

  useEffect(() => {
    if (!isExpanded || isShrunk) return;

    const handleScroll = () => {
      if (isInitiallyExpanded.current && !ignoreScrollRef.current) {
        setIsShrunk(true);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isExpanded, isShrunk]);

  useEffect(() => {
    if (!isExpanded || !containerRef.current) return;

    const isMobile = window.innerWidth < 768;
    const baseHeightPx = isMobile ? 230 : 480;
    const targetHeight = ambientScale > 0 ? baseHeightPx / ambientScale : baseHeightPx;

    if (isShrunk) {
      // Shrink card height to 70% (maintaining the 20px left/right breakout gaps)
      gsap.to(containerRef.current, {
        height: 0.7 * targetHeight,
        duration: 1.0,
        ease: "power2.inOut",
      });

      // Scale track to 0.7, but expand width to 142.857% so visual width stays exactly 100%
      if (trackRef.current) {
        gsap.to(trackRef.current, {
          width: "142.857%",
          scale: 0.7,
          duration: 1.0,
          ease: "power2.inOut",
          transformOrigin: "left center",
        });

        gsap.to(trackRef.current, {
          scrollLeft: 380, // scroll right by 380px to show content/images while shrinking
          duration: 1.0,
          ease: "power2.inOut",
        });
      }
    } else {
      // Zoom back to original size
      gsap.to(containerRef.current, {
        height: targetHeight,
        duration: 1.0,
        ease: "power2.inOut",
      });

      if (trackRef.current) {
        gsap.to(trackRef.current, {
          width: "100%",
          scale: 1.0,
          duration: 1.0,
          ease: "power2.inOut",
          transformOrigin: "left center",
          clearProps: "width,transform",
        });
      }
    }
  }, [isShrunk, isExpanded, ambientScale]);

  const handleContainerClickCapture = (e: React.MouseEvent) => {
    if (isExpanded && isShrunk) {
      e.stopPropagation();
      e.preventDefault();

      // Temporarily ignore scroll events for 800ms while zooming back to original size
      ignoreScrollRef.current = true;
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
      scrollTimeoutRef.current = setTimeout(() => {
        ignoreScrollRef.current = false;
      }, 800);

      setIsShrunk(false);
    }
  };

  // No per-project route exists to share, so share links point at the
  // current page URL alongside the project title.
  const shareUrl = typeof window !== "undefined" ? window.location.href : "";

  const handleExpandClick = (e: React.MouseEvent) => {
    const cardEl = e.currentTarget;
    const img = cardEl.querySelector(".project-slide-image") || cardEl;
    const metadataBlock = cardEl.querySelector(".project-metadata");
    const titleElement = metadataBlock?.querySelector("h2") || metadataBlock?.children[1];

    firstRect.current = {
      rect: img.getBoundingClientRect(),
      scrollX: window.scrollX,
      scrollY: window.scrollY
    };
    if (titleElement) {
      titleFirstRect.current = {
        rect: titleElement.getBoundingClientRect(),
        scrollX: window.scrollX,
        scrollY: window.scrollY
      };
    }
    onExpand();
  };



  // Smooth height and layout transitions via GSAP when expansion state changes (using layout effect to prevent flashes before browser paints)
  useIsomorphicLayoutEffect(() => {
    if (!containerRef.current) return;

    if (isExpanded) {
      const isMobile = window.innerWidth < 768;
      const baseHeightPx = isMobile ? 230 : 480;

      const counterScale = ambientScale > 0 ? 1 / ambientScale : 1;
      const targetHeight = ambientScale > 0 ? baseHeightPx / ambientScale : baseHeightPx;
      gsap.set(containerRef.current, {
        scaleX: counterScale,
        scaleY: 1,
        transformOrigin: "top center",
      });

      gsap.fromTo(
        containerRef.current,
        { height: containerRef.current.offsetHeight || "80px" },
        { height: targetHeight, duration: 1.6, ease: "power2.inOut" }
      );

      // Stagger other horizontal items on load (excluding the image)
      if (containerRef.current) {
        gsap.fromTo(
          containerRef.current.querySelectorAll(".reel-item-text"),
          { x: 50, opacity: 0 },
          { x: 0, opacity: 1, duration: 1.5, stagger: 0.12, ease: "power2.out", delay: 0.2 }
        );
      }

      // FLIP expanded hero image zoom animation
      if (firstRect.current && imageRef.current) {
        const first = firstRect.current;
        const lastRect = imageRef.current.getBoundingClientRect();

        const firstAbsoluteLeft = first.rect.left + first.scrollX;
        const firstAbsoluteTop = first.rect.top + first.scrollY;

        const lastAbsoluteLeft = lastRect.left + window.scrollX;
        const lastAbsoluteTop = lastRect.top + window.scrollY;

        const deltaX = firstAbsoluteLeft - lastAbsoluteLeft;
        const deltaY = firstAbsoluteTop - lastAbsoluteTop;

        const deltaW = first.rect.width / lastRect.width;
        const deltaH = first.rect.height / lastRect.height;

        gsap.set(imageRef.current, {
          x: deltaX,
          y: deltaY,
          scaleX: deltaW,
          scaleY: deltaH,
          transformOrigin: "top left"
        });

        gsap.to(imageRef.current, {
          x: 0,
          y: 0,
          scaleX: 1,
          scaleY: 1,
          duration: 1.6,
          ease: "power2.inOut",
          clearProps: "transform"
        });
      }

      // FLIP expanded project title zoom animation
      if (titleFirstRect.current && expandedTitleRef.current) {
        const firstT = titleFirstRect.current;
        const lastRectT = expandedTitleRef.current.getBoundingClientRect();

        const firstAbsoluteLeft = firstT.rect.left + firstT.scrollX;
        const firstAbsoluteTop = firstT.rect.top + firstT.scrollY;

        const lastAbsoluteLeft = lastRectT.left + window.scrollX;
        const lastAbsoluteTop = lastRectT.top + window.scrollY;

        const deltaX = firstAbsoluteLeft - lastAbsoluteLeft;
        const deltaY = firstAbsoluteTop - lastAbsoluteTop;

        const deltaW = firstT.rect.width / lastRectT.width;
        const deltaH = firstT.rect.height / lastRectT.height;

        gsap.set(expandedTitleRef.current, {
          x: deltaX,
          y: deltaY,
          scaleX: deltaW,
          scaleY: deltaH,
          transformOrigin: "top left"
        });

        gsap.to(expandedTitleRef.current, {
          x: 0,
          y: 0,
          scaleX: 1,
          scaleY: 1,
          duration: 1.6,
          ease: "power2.inOut",
          clearProps: "transform"
        });
      }

      // Dynamic Camera (Viewport) Scroll-Tracking
      if (!previewMode) {
        let startTime = performance.now();
        const duration = 1600;

        const trackScroll = (time: number) => {
          const elapsed = time - startTime;
          if (containerRef.current) {
            const containerTop = containerRef.current.getBoundingClientRect().top + window.scrollY;
            const targetHeightVal = isMobile ? 230 : 480;
            const finalScrollTop = (containerTop + targetHeightVal / 2) - window.innerHeight / 2;

            window.scrollTo({
              top: finalScrollTop,
              behavior: "auto"
            });

            if (elapsed < duration) {
              requestAnimationFrame(trackScroll);
            }
          }
        };
        requestAnimationFrame(trackScroll);
      }

      // Auto-scroll timeline to start (align flush left)
      if (trackRef.current) {
        trackRef.current.scrollLeft = 0;
      }
    } else {
      gsap.to(containerRef.current, {
        height: "auto",
        duration: 0, // instant collapse to stabilize layout instantly
        onComplete: () => {
          gsap.set(containerRef.current, { clearProps: "height,scaleX,scaleY,transformOrigin" });
        }
      });
    }
  }, [isExpanded, previewMode, ambientScale]);

  // Drag-scroll for horizontal timeline
  const handleMouseDown = (e: React.MouseEvent) => {
    const track = trackRef.current;
    if (!track) return;
    isDragging.current = true;
    startX.current = e.pageX - track.offsetLeft;
    scrollLeft.current = track.scrollLeft;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const track = trackRef.current;
    if (!isDragging.current || !track) return;
    e.preventDefault();
    const x = e.pageX - track.offsetLeft;
    const walk = (x - startX.current) * 1.5;
    track.scrollLeft = scrollLeft.current - walk;
  };

  const handleMouseUpOrLeave = () => {
    isDragging.current = false;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const track = trackRef.current;
    if (!track) return;
    isDragging.current = true;
    startX.current = e.touches[0].pageX - track.offsetLeft;
    scrollLeft.current = track.scrollLeft;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const track = trackRef.current;
    if (!isDragging.current || !track) return;
    const x = e.touches[0].pageX - track.offsetLeft;
    const walk = (x - startX.current) * 1.5;
    track.scrollLeft = scrollLeft.current - walk;
  };

  const scrollRight = () => {
    if (trackRef.current) {
      trackRef.current.scrollBy({ left: 350, behavior: "smooth" });
    }
  };

  const scrollLeftNav = () => {
    if (trackRef.current) {
      trackRef.current.scrollBy({ left: -350, behavior: "smooth" });
    }
  };

  const renderEmblem = (id: string) => {
    switch (id) {
      case "monolith-pavilion":
        return (
          <svg className="w-5 h-5 text-black" viewBox="0 0 24 24" fill="currentColor">
            <rect x="6" y="6" width="12" height="12" />
          </svg>
        );
      case "helix-tower":
        return (
          <svg className="w-5 h-5 text-black" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="12" cy="12" r="8" />
            <path d="M12 8v4l3 1.5" />
          </svg>
        );
      case "obsidian-library":
        return (
          <svg className="w-5 h-5 text-black" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="12,2 22,8.5 22,17.5 12,22 2,17.5 2,8.5" />
          </svg>
        );
      default:
        return (
          <svg className="w-5 h-5 text-black" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 3L2 12h3v8h14v-8h3L12 3zm0 11.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
          </svg>
        );
    }
  };

  return (
    <div
      ref={containerRef}
      onClickCapture={handleContainerClickCapture}
      className={`project-card-container mb-4 md:mb-8 overflow-hidden border-none ${
        isExpanded
          ? "w-full md:w-[calc(100vw-40px)] md:ml-[calc(-50vw+50%)] pl-0 is-expanded"
          : "w-full px-4 md:px-8"
      }`}
    >
      {!isExpanded ? (
        /* COLLAPSED STATE: large alternating pill card — image one side, copy the other */
        <div
          onClick={handleExpandClick}
          className={`group flex flex-col md:flex-row ${
            isReversed ? "md:flex-row-reverse" : ""
          } items-center gap-3 md:gap-6 min-h-[150px] md:min-h-[190px] p-3 md:p-4 rounded-[24px] md:rounded-full bg-[#DDE3D3] shadow-none cursor-pointer`}
        >
          {/* Image */}
          <div
            className="project-card relative w-full md:w-[40%] aspect-[16/10] md:aspect-[2/1] rounded-[18px] md:rounded-full overflow-hidden shrink-0 shadow-none"
          >
            <Image
              src={project.mainImage}
              alt={project.title}
              fill
              sizes="(max-width: 768px) 90vw, 1000px"
              unoptimized={previewMode || isBlobOrDataUrl(project.mainImage)}
              className="project-slide-image object-cover w-full h-full transition-transform duration-[1.2s] ease-out group-hover:scale-105"
            />
          </div>

          {/* Metadata */}
          <div className="project-metadata flex-1 flex flex-col items-center text-center gap-2 md:gap-3 pointer-events-none px-2 md:px-6">
            <div className="hidden" aria-hidden>
              {renderEmblem(project.id)}
            </div>
            {/* Title + location only — this exact shape is what FLIP-morphs
                into the expanded view's title block (handleExpandClick reads
                this as metadataBlock.children[1]). Keep the divider and
                description OUTSIDE this div: the expanded side has no
                equivalent for them, so including them here would give FLIP
                a "before" shape wildly different from its "after" shape
                (a tall multi-line block collapsing into a small one-liner),
                which is what made the expand look like it "broke" instead
                of smoothly growing. */}
            <div>
              <h2 className="font-serif text-lg sm:text-2xl md:text-[1.8rem] leading-tight tracking-wide uppercase text-[#2A4436]">
                {project.title}
              </h2>
              <p className="mt-1.5 text-xs md:text-sm text-[#3C5645] font-medium tracking-wide">
                {project.location}.
              </p>
            </div>
            <div>
              <div className="w-10 h-[2px] bg-[#C2A478] mx-auto" />
              {project.shortDescription && (
                <p className="mt-2.5 max-w-md mx-auto text-[13px] md:text-sm text-[#3C5645]/80 font-medium leading-relaxed">
                  {project.shortDescription}
                </p>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* EXPANDED STATE: Cardless horizontal track, floats directly on white page canvas */
        <div className="relative w-full h-full bg-transparent flex flex-col">
          {/* Horizontal Track: no card background, floats directly on white background */}
          <div
            ref={trackRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUpOrLeave}
            onMouseLeave={handleMouseUpOrLeave}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleMouseUpOrLeave}
            className="w-full flex-1 flex flex-row items-start overflow-x-auto overflow-y-hidden whitespace-nowrap select-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] pt-2 md:pt-4 pl-5 md:pl-[20px]"
            style={{ cursor: isDragging.current ? "grabbing" : "grab" }}
          >
            {/* Reel Item 1: Emblem, Title, Location, Specs (scrolls left) */}
            <div className="reel-item w-auto min-w-[180px] max-w-[320px] h-full flex flex-col justify-center pr-6 md:pr-8 shrink-0 whitespace-normal">
              <div className="space-y-4 flex flex-col items-start text-left w-full">
                <div className="relative w-6 h-6 flex items-center justify-center border border-black/10 rounded bg-white cursor-pointer reel-item-text" onClick={onCollapse}>
                  {renderEmblem(project.id)}
                </div>
                <div ref={expandedTitleRef} className="flex flex-col items-start text-left w-full">
                  <h2 className="font-sans font-black tracking-tight leading-[1.0] text-black text-xl uppercase cursor-pointer hover:text-[#C2A478] text-left" onClick={onCollapse}>
                    {project.title}
                  </h2>
                  <span className="block mt-1 text-[8px] font-bold tracking-[0.2em] text-black/40 uppercase text-left">
                    {project.location}
                  </span>
                </div>
                
                <div className="space-y-2 pt-3 border-t border-black/5 text-left flex flex-col items-start w-full reel-item-text">
                  <div className="space-y-0.5 text-left">
                    <span className="block text-[7px] font-bold tracking-[0.15em] text-black/35 uppercase">CLIENT</span>
                    <span className="block text-[10px] font-black text-black uppercase">{project.stats.find(s => s.label === "Client")?.value || "MONOLITH"}</span>
                  </div>
                  <div className="space-y-0.5 text-left">
                    <span className="block text-[7px] font-bold tracking-[0.15em] text-black/35 uppercase">TYPOLOGY</span>
                    <span className="block text-[10px] font-black text-black uppercase">{project.category || project.mainCategory}</span>
                  </div>
                  <div className="space-y-0.5 text-left">
                    <span className="block text-[7px] font-bold tracking-[0.15em] text-black/35 uppercase">SIZE M2</span>
                    <span className="block text-[10px] font-black text-black uppercase">{project.stats.find(s => s.label === "Site Area")?.value || "1,200 m²"}</span>
                  </div>
                  <div className="space-y-0.5 text-left">
                    <span className="block text-[7px] font-bold tracking-[0.15em] text-black/35 uppercase">STATUS</span>
                    <span className="block text-[10px] font-black text-black uppercase">COMPLETED</span>
                  </div>
                  
                  {/* Share Block */}
                  <div className="flex items-center space-x-2.5 pt-3 border-t border-black/5 w-full justify-start">
                    <span className="text-[7px] font-bold tracking-[0.15em] text-black/35 uppercase">SHARE</span>
                    <div className="flex items-center space-x-1.5">
                      <a
                        href={`mailto:?subject=${encodeURIComponent(project.title)}&body=${encodeURIComponent(`${project.title} — ${shareUrl}`)}`}
                        className="p-0.5 flex items-center justify-center rounded-sm"
                        aria-label="Share via Email"
                      >
                        <svg className="w-3 h-3 text-black/60 hover:text-black transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <rect width="20" height="16" x="2" y="4" rx="2" />
                          <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                        </svg>
                      </a>
                      <a
                        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-0.5 flex items-center justify-center rounded-sm"
                        aria-label="Share on Facebook"
                      >
                        <svg className="w-3 h-3 text-black/60 hover:text-black transition-colors" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                        </svg>
                      </a>
                      <a
                        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-0.5 flex items-center justify-center rounded-sm"
                        aria-label="Share on LinkedIn"
                      >
                        <svg className="w-3 h-3 text-black/60 hover:text-black transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                          <rect width="4" height="12" x="2" y="9" />
                          <circle cx="4" cy="4" r="2" />
                        </svg>
                      </a>
                      <a
                        href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(project.title)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-0.5 flex items-center justify-center rounded-sm"
                        aria-label="Share on X"
                      >
                        <svg className="w-2.5 h-2.5 text-black/60 hover:text-black fill-current transition-colors" viewBox="0 0 24 24">
                          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                        </svg>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div ref={imageRef} className="reel-item w-[90vw] md:w-[785px] h-full md:h-[453px] shrink-0 ml-1 mr-2 md:ml-1.5 md:mr-4 flex items-center justify-center cursor-zoom-out" onClick={onCollapse}>
              <div className="relative w-full h-full overflow-hidden rounded border border-black/5 bg-[#F9F9F9]">
                <Image
                  src={project.mainImage}
                  alt={project.title}
                  fill
                  priority
                  sizes="(max-width: 768px) 90vw, 1000px"
                  unoptimized={previewMode || isBlobOrDataUrl(project.mainImage)}
                  className="expanded-hero-image object-cover w-full h-full pointer-events-none"
                />
              </div>
            </div>

            {/* Reel Item 3: Design Philosophy Narrative */}
            <div className="reel-item reel-item-text min-w-[340px] w-[340px] h-full flex flex-col justify-center px-6 shrink-0 whitespace-normal">
              <div className="space-y-3">
                <h4 className="font-sans text-[9px] font-bold tracking-[0.25em] text-[#C2A478] uppercase pb-1.5 border-b border-black/5">
                  Concept Narrative
                </h4>
                <p className="font-serif text-xs md:text-sm text-black/80 leading-relaxed font-light">
                  {project.longDescription}
                </p>
              </div>
            </div>

            {/* Reel Item 4: Interactive Project Location Map */}
            {project.latitude !== undefined && project.longitude !== undefined && (
              <div className="reel-item reel-item-text min-w-[90vw] md:min-w-[420px] w-[90vw] md:w-[420px] h-full shrink-0 mx-2 md:mx-4 flex flex-col justify-between whitespace-normal bg-white border border-black/5 rounded p-4 text-left">
                <div className="space-y-1">
                  <h4 className="font-sans text-[9px] font-bold tracking-[0.25em] text-[#C2A478] uppercase pb-1.5 border-b border-black/5">
                    Project Location
                  </h4>
                  <span className="block text-[11px] font-black text-black uppercase mt-2">
                    {project.location}
                  </span>
                  <span className="block font-mono text-[8px] text-black/45 tracking-wider uppercase">
                    {dec2dms(project.latitude, true)} / {dec2dms(project.longitude, false)}
                  </span>
                </div>
                <div className="flex-1 w-full mt-3 overflow-hidden rounded border border-black/5">
                  <ProjectMap latitude={project.latitude} longitude={project.longitude} title={project.title} />
                </div>
              </div>
            )}

            {/* Reel Items 5+: Perspectives (Zoomed up to 1600x935px, Aspect 320:187) */}
            {project.gallery.slice(1).map((img, idx) => (
              <div
                key={idx}
                className="reel-item w-[90vw] md:w-[785px] h-full md:h-[453px] shrink-0 mx-2 md:mx-4 flex items-center justify-center cursor-zoom-out"
                onClick={onCollapse}
              >
                <div className="relative w-full h-full rounded overflow-hidden border border-black/5 bg-[#F7F7F7]">
                  <Image
                    src={img}
                    alt={`${project.title} perspective ${idx + 2}`}
                    fill
                    sizes="(max-width: 768px) 90vw, 1000px"
                    unoptimized={previewMode || isBlobOrDataUrl(img)}
                    className="object-cover w-full h-full pointer-events-none"
                  />
                  <div className="absolute bottom-3 left-3 font-mono text-[7px] tracking-[0.15em] text-black/70 bg-white/95 px-2 py-1 rounded border border-black/5 shadow-sm">
                    PERSPECTIVE {(idx + 2).toString().padStart(2, "0")}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
