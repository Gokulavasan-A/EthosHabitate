"use client";

import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { Project, ProjectBlock } from "@/data/projects";
import Image from "next/image";
import { ArrowUpRight, X, ArrowLeft, ArrowRight } from "lucide-react";
import gsap from "gsap";
import ProjectMap from "./ProjectMap";
import RichText from "./RichText";
import type { TextAlign } from "@/types/cms";

const TEXT_ALIGN_CLASS: Record<TextAlign, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

// The no-heading divider is a fixed-width bar, so it needs its own nudge to
// follow the block's alignment.
const TEXT_RULE_CLASS: Record<TextAlign, string> = {
  left: "",
  center: "mx-auto",
  right: "ml-auto",
};

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Resting height of the expanded film roll.
 *
 * Desktop keeps the fixed 480px drafting-sheet height the reel was drawn for.
 * Below that the height is taken from the viewport instead of the old flat
 * 230px: on a phone that value was shorter than the spec column (~293px) and
 * the concept narrative (~235px), so both were sliced off mid-line by the
 * track's `overflow-y-hidden` with no way to reach the rest.
 */
function expandedBaseHeight() {
  if (typeof window === "undefined") return 480;
  const vh = window.innerHeight;
  if (window.innerWidth >= 768) {
    // Wide does not mean tall: a phone held in landscape is ~800px across and
    // only ~375px high, and a flat 480px sheet there stands taller than the
    // screen it opens on. Any viewport with room for the full sheet still
    // gets exactly the 480px it always had.
    return Math.round(Math.min(480, Math.max(vh * 0.8, 300)));
  }
  return Math.round(Math.min(Math.max(vh * 0.58, 380), 520));
}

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
  // An explicit Layout choice from the CMS wins; without one the list keeps
  // its old rhythm of alternating sides by position. Previously `layout` was
  // saved but read by nothing, so the setting appeared to do nothing at all.
  const isReversed =
    project.layout === "reversed"
      ? true
      : project.layout === "default"
        ? false
        : index % 2 === 1;
  const trackRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const firstRect = useRef<{ rect: DOMRect; scrollX: number; scrollY: number } | null>(null);
  const titleFirstRect = useRef<{ rect: DOMRect; scrollX: number; scrollY: number } | null>(null);
  const expandedTitleRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const scrollLeft = useRef(0);
  /** Raw page coords of the touch that started a drag, to judge its axis. */
  const touchStart = useRef({ x: 0, y: 0 });

  const [isShrunk, setIsShrunk] = useState(false);
  // Re-measured on resize/rotate so an open card follows the viewport instead
  // of keeping the height it happened to be given when it was opened.
  const [baseHeight, setBaseHeight] = useState(480);
  const [isCompact, setIsCompact] = useState(false);
  const isInitiallyExpanded = useRef(false);
  const ignoreScrollRef = useRef(false);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const apply = () => {
      const compact = window.innerWidth < 768;
      setBaseHeight(expandedBaseHeight());
      setIsCompact(compact);
      // Rotating a phone to landscape (or narrowing a desktop window) crosses
      // into the compact layout, where the shrunk state has no way back.
      if (compact) setIsShrunk(false);
    };
    apply();
    window.addEventListener("resize", apply);
    window.addEventListener("orientationchange", apply);
    return () => {
      window.removeEventListener("resize", apply);
      window.removeEventListener("orientationchange", apply);
    };
  }, []);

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

  // Scrolling the page shrinks an expanded card to 70% so the rest of the
  // exhibition stays reachable. In the admin live preview the card is one
  // element on a long form, so page scrolling is constant and unrelated —
  // there it would randomly shrink and side-scroll the reel under the
  // editor's hands, so the behaviour is off in previewMode.
  //
  // It is off on phones too. The shrink scales the reel by 0.7 *and* takes
  // the container to 70% height, so the panes lose height twice over; a
  // desktop card absorbs that, a phone card ends up clipping the spec column
  // outright. Scrolling is also the main way anyone moves around a phone, so
  // the card would collapse the moment the visitor did the obvious thing and
  // then need a deliberate tap to come back.
  useEffect(() => {
    if (previewMode || isCompact || !isExpanded || isShrunk) return;

    const handleScroll = () => {
      if (isInitiallyExpanded.current && !ignoreScrollRef.current) {
        setIsShrunk(true);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isExpanded, isShrunk, previewMode, isCompact]);

  // Axis split for an open card: a sideways gesture browses the film-roll, a
  // vertical one is left alone so it still scrolls the page and triggers the
  // shrink above. Only gestures the user actually aimed sideways are claimed
  // here — Lenis would otherwise swallow a diagonal trackpad swipe and turn
  // it into page scroll, which is why sideways browsing appeared dead.
  //
  // Registered natively rather than via onWheel/onTouchMove: React attaches
  // both passively at the root, where preventDefault is ignored.
  useEffect(() => {
    const track = trackRef.current;
    if (!isExpanded || !track) return;

    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || !e.deltaX) return;

      const maxScroll = track.scrollWidth - track.clientWidth;
      e.preventDefault();
      track.scrollLeft = Math.max(
        0,
        Math.min(maxScroll, track.scrollLeft + e.deltaX),
      );
    };

    // The touch drag handlers below already move the reel; this only stops
    // the page riding along with a sideways swipe on mobile.
    const handleTouchMove = (e: TouchEvent) => {
      if (!isDragging.current || e.touches.length !== 1) return;
      const dx = Math.abs(e.touches[0]!.pageX - touchStart.current.x);
      const dy = Math.abs(e.touches[0]!.pageY - touchStart.current.y);
      if (dx > dy && e.cancelable) e.preventDefault();
    };

    track.addEventListener("wheel", handleWheel, { passive: false });
    track.addEventListener("touchmove", handleTouchMove, { passive: false });
    return () => {
      track.removeEventListener("wheel", handleWheel);
      track.removeEventListener("touchmove", handleTouchMove);
    };
  }, [isExpanded]);

  useEffect(() => {
    if (!isExpanded || !containerRef.current) return;

    const targetHeight = ambientScale > 0 ? baseHeight / ambientScale : baseHeight;

    if (isShrunk) {
      // Shrink card height to 70% (maintaining the 20px left/right breakout gaps)
      gsap.to(containerRef.current, {
        height: 0.7 * targetHeight,
        duration: 1.0,
        ease: "power2.inOut",
        // Supersede any height tween still running (expand, or a previous
        // shrink/zoom) instead of both writing height each frame.
        overwrite: "auto",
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
        overwrite: "auto",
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
  }, [isShrunk, isExpanded, ambientScale, baseHeight]);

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
      const baseHeightPx = expandedBaseHeight();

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
        { height: targetHeight, duration: 1.6, ease: "power2.inOut", overwrite: "auto" }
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
            const finalScrollTop = (containerTop + baseHeightPx / 2) - window.innerHeight / 2;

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

      // A FLIP "first" rect is only valid for the click that captured it.
      // Clearing it here stops a later expand — from the preview's own
      // Expand button, or from this effect re-running on an ambientScale
      // change — from replaying a stale, wildly wrong transform that leaves
      // the title and hero parked off-screen.
      firstRect.current = null;
      titleFirstRect.current = null;
    } else {
      // Kill first, then clear. GSAP does not auto-kill tweens targeting the
      // same property, so an expand (1.6s) or shrink (1.0s) tween still in
      // flight when the card is collapsed keeps writing `height` every frame
      // and drags the collapsed card straight back up to the expanded height
      // — leaving a card-sized empty gap in the list. Clearing without
      // killing is exactly the bug: the clear lands, then the live tween
      // overwrites it on the very next frame.
      gsap.killTweensOf(containerRef.current);
      gsap.set(containerRef.current, {
        clearProps: "height,scaleX,scaleY,transformOrigin",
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
    touchStart.current = { x: e.touches[0].pageX, y: e.touches[0].pageY };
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

  // Everything that trails the hero pane, in authored order. `blocks` comes
  // from the CMS and mixes photos with text blocks; the older `gallery`
  // string list (demo data, and any project saved before text blocks existed)
  // is treated as an all-image reel so nothing changes for it.
  const trailingBlocks: ProjectBlock[] = (() => {
    if (!project.blocks?.length) {
      return project.gallery.slice(1).map((url) => ({ type: "image" as const, url }));
    }
    const rest = [...project.blocks];
    // The hero pane already shows the cover, so drop that single block —
    // matched by URL rather than by index, since a text block can now sit
    // first and the cover is not necessarily block zero.
    let heroIdx = rest.findIndex(
      (b) => b.type === "image" && b.url === project.mainImage,
    );
    if (heroIdx === -1) heroIdx = rest.findIndex((b) => b.type === "image");
    if (heroIdx !== -1) rest.splice(heroIdx, 1);
    return rest;
  })();

  // Empty text blocks are noise on the public site, but in the admin preview
  // they're the placeholder the editor just added and is about to type into —
  // showing them is how the preview stays honest about the reel's order.
  let perspectiveNo = 1;
  const trailingItems = trailingBlocks
    .filter(
      (b) =>
        b.type === "image" ||
        previewMode ||
        b.content.trim() ||
        b.heading?.trim(),
    )
    .map((block, idx) =>
      block.type === "image"
        ? { ...block, key: `image-${idx}-${block.url}`, no: ++perspectiveNo }
        : { ...block, key: `text-${idx}` },
    );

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
          ? previewMode
            ? // The preview lives inside a fixed-width admin panel that clips
              // its overflow. The public full-bleed breakout below is measured
              // against the viewport, so inside that panel it dragged the card
              // ~half a viewport to the left and the clipped edge swallowed the
              // first reel item — emblem, title, location and specs. Stay
              // inside the panel and let the reel scroll horizontally instead.
              "w-full is-expanded"
            : "w-full md:w-[calc(100vw-40px)] md:ml-[calc(-50vw+50%)] pl-0 is-expanded"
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
          {/* Collapsing used to be discoverable only by guessing that the
              title, emblem or a photo was clickable. On touch, where there is
              no hover cue at all, that left the open reel with no visible way
              out — so the affordance is now explicit. */}
          <button
            type="button"
            onClick={onCollapse}
            aria-label={`Close ${project.title}`}
            className="absolute top-1 right-2 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-white/85 text-black/60 backdrop-blur-sm transition-colors hover:text-black md:top-2 md:right-5"
          >
            <X className="h-4 w-4" />
          </button>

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
            // Horizontal-only: Lenis keeps handling vertical gestures here, so
            // scrolling down over an open card still moves the page and
            // shrinks it. Without this Lenis claims any diagonal swipe as page
            // scroll and the reel never moves sideways.
            data-lenis-prevent-horizontal
            className="w-full flex-1 flex flex-row items-start overflow-x-auto overflow-y-hidden whitespace-nowrap select-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] pt-2 md:pt-4 pl-5 md:pl-[20px]"
            style={{ cursor: isDragging.current ? "grabbing" : "grab" }}
          >
            {/* Reel Item 1: Emblem, Title, Location, Specs (scrolls left) */}
            <div className="reel-item w-auto min-w-[240px] max-w-[80vw] md:min-w-[320px] md:max-w-[400px] h-full flex flex-col justify-center pr-4 md:pr-6 shrink-0 whitespace-normal">
              {/* Scrollable as a backstop: on a short viewport (landscape
                  phone, small laptop) the sheet can end up shorter than the
                  spec list, and clipping it would hide project data outright. */}
              <div className="space-y-4 md:space-y-6 flex flex-col items-start text-left w-full px-1 py-2 max-h-full overflow-y-auto overscroll-contain [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
                <div className="relative w-8 h-8 flex items-center justify-center cursor-pointer reel-item-text" onClick={onCollapse}>
                  {renderEmblem(project.id)}
                </div>
                <div ref={expandedTitleRef} className="flex flex-col items-start text-left w-full">
                  <h2 className="font-sans font-black tracking-tight leading-[1.05] text-black text-[1.5rem] sm:text-[1.75rem] md:text-[2.15rem] uppercase cursor-pointer hover:text-[#C2A478] text-left [text-shadow:0_1px_0_rgba(253,252,249,0.85)]" onClick={onCollapse}>
                    {project.title}
                  </h2>
                  <span className="block mt-2 text-[11px] md:text-xs font-semibold tracking-[0.18em] text-black/70 uppercase text-left [text-shadow:0_1px_0_rgba(253,252,249,0.8)]">
                    {project.location}
                  </span>
                </div>
                
                <div className="space-y-2.5 md:space-y-3.5 pt-3 md:pt-4 border-t border-black/10 text-left flex flex-col items-start w-full reel-item-text">
                  <div className="space-y-1 text-left">
                    <span className="block text-[10px] font-bold tracking-[0.16em] text-black/55 uppercase [text-shadow:0_1px_0_rgba(253,252,249,0.8)]">CLIENT</span>
                    <span className="block text-sm md:text-base font-black text-black uppercase [text-shadow:0_1px_0_rgba(253,252,249,0.85)]">{project.stats.find(s => s.label === "Client")?.value || "MONOLITH"}</span>
                  </div>
                  <div className="space-y-1 text-left">
                    <span className="block text-[10px] font-bold tracking-[0.16em] text-black/55 uppercase [text-shadow:0_1px_0_rgba(253,252,249,0.8)]">TYPOLOGY</span>
                    <span className="block text-sm md:text-base font-black text-black uppercase [text-shadow:0_1px_0_rgba(253,252,249,0.85)]">{project.category || project.mainCategory}</span>
                  </div>
                  <div className="space-y-1 text-left">
                    <span className="block text-[10px] font-bold tracking-[0.16em] text-black/55 uppercase [text-shadow:0_1px_0_rgba(253,252,249,0.8)]">SIZE M2</span>
                    <span className="block text-sm md:text-base font-black text-black uppercase [text-shadow:0_1px_0_rgba(253,252,249,0.85)]">{project.stats.find(s => s.label === "Site Area")?.value || "1,200 m²"}</span>
                  </div>
                  <div className="space-y-1 text-left">
                    <span className="block text-[10px] font-bold tracking-[0.16em] text-black/55 uppercase [text-shadow:0_1px_0_rgba(253,252,249,0.8)]">STATUS</span>
                    <span className="block text-sm md:text-base font-black text-black uppercase [text-shadow:0_1px_0_rgba(253,252,249,0.85)]">COMPLETED</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Photos keep a landscape frame on phones. With `h-full` they took
                the reel's full (now taller) height and cropped a wide
                architectural shot into a portrait sliver. */}
            <div ref={imageRef} className="reel-item w-[86vw] aspect-[4/3] max-h-full self-center md:self-start md:w-[785px] md:aspect-auto md:h-[453px] shrink-0 ml-1 mr-2 md:ml-1.5 md:mr-4 flex items-center justify-center cursor-zoom-out" onClick={onCollapse}>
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
            <div className="reel-item reel-item-text w-[82vw] max-w-[360px] md:w-[460px] md:min-w-[460px] md:max-w-none h-full flex flex-col justify-center px-3 md:px-4 shrink-0 whitespace-normal">
              <div className="space-y-4 px-1 py-2 max-h-full overflow-y-auto overscroll-contain [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
                <h4 className="font-sans text-[11px] font-bold tracking-[0.22em] text-[#8A7048] uppercase pb-2 border-b border-black/15 [text-shadow:0_1px_0_rgba(253,252,249,0.8)]">
                  Concept Narrative
                </h4>
                <p className="font-serif text-base md:text-lg text-black leading-[1.7] font-normal [text-shadow:0_1px_0_rgba(253,252,249,0.9)]">
                  {project.longDescription}
                </p>
              </div>
            </div>

            {/* Reel Item 4: Interactive Project Location Map */}
            {project.latitude !== undefined && project.longitude !== undefined && (
              <div className="reel-item reel-item-text w-[86vw] md:w-[420px] md:min-w-[420px] h-full shrink-0 mx-2 md:mx-4 flex flex-col justify-between whitespace-normal bg-transparent p-4 md:p-6 text-left">
                <div className="space-y-1">
                  <h4 className="font-sans text-[11px] font-bold tracking-[0.22em] text-[#8A7048] uppercase pb-2 border-b border-black/10">
                    Project Location
                  </h4>
                  <span className="block text-sm md:text-base font-black text-black uppercase mt-2">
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

            {/* Reel Items 5+: Perspectives and authored text blocks, in the
                order they were arranged in the CMS gallery. */}
            {trailingItems.map((item) =>
              item.type === "text" ? (
                <div
                  key={item.key}
                  className={`reel-item reel-item-text w-[82vw] max-w-[340px] md:w-[440px] md:min-w-[440px] md:max-w-none h-full flex flex-col justify-center px-3 md:px-4 shrink-0 whitespace-normal ${
                    TEXT_ALIGN_CLASS[item.align ?? "left"]
                  }`}
                >
                  <div className="space-y-4 px-1 py-2 max-h-full overflow-y-auto overscroll-contain [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
                    {item.heading?.trim() ? (
                      // Matches the Concept Narrative pane's heading so an
                      // authored block reads as part of the same reel.
                      <h4 className="font-sans text-[11px] font-bold tracking-[0.22em] text-[#8A7048] uppercase pb-2 border-b border-black/10">
                        {item.heading}
                      </h4>
                    ) : (
                      <div
                        className={`w-8 h-[2px] bg-[#C2A478] ${
                          TEXT_RULE_CLASS[item.align ?? "left"]
                        }`}
                      />
                    )}
                    {item.content.trim() ? (
                      <RichText
                        content={item.content}
                        size={item.size}
                        align={item.align}
                        className="font-serif text-base md:text-lg text-black/90 font-normal leading-[1.7]"
                      />
                    ) : (
                      !item.heading?.trim() && (
                        <p className="font-mono text-[9px] tracking-[0.18em] uppercase text-black/35">
                          Empty text block
                        </p>
                      )
                    )}
                  </div>
                </div>
              ) : (
                <div
                  key={item.key}
                  className="reel-item w-[86vw] aspect-[4/3] max-h-full self-center md:self-start md:w-[785px] md:aspect-auto md:h-[453px] shrink-0 mx-2 md:mx-4 flex items-center justify-center cursor-zoom-out"
                  onClick={onCollapse}
                >
                  <div className="relative w-full h-full rounded overflow-hidden border border-black/5 bg-[#F7F7F7]">
                    <Image
                      src={item.url}
                      alt={`${project.title} perspective ${item.no}`}
                      fill
                      sizes="(max-width: 768px) 90vw, 1000px"
                      unoptimized={previewMode || isBlobOrDataUrl(item.url)}
                      className="object-cover w-full h-full pointer-events-none"
                    />
                    <div className="absolute bottom-3 left-3 font-mono text-[9px] md:text-[7px] tracking-[0.15em] text-black/70 bg-white/95 px-2 py-1 rounded border border-black/5 shadow-sm">
                      PERSPECTIVE {item.no.toString().padStart(2, "0")}
                    </div>
                  </div>
                </div>
              ),
            )}
          </div>
        </div>
      )}
    </div>
  );
}
