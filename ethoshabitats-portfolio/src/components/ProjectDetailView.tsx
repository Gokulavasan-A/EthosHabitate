"use client";

import { useEffect, useRef } from "react";
import { Project } from "@/data/projects";
import Image from "next/image";
import { X, ArrowLeft, ArrowRight } from "lucide-react";
import gsap from "gsap";
import { useFocusTrap } from "@/lib/useFocusTrap";

interface ProjectDetailViewProps {
  project: Project;
  onClose: () => void;
  onNext: () => void;
  onPrev: () => void;
}

export default function ProjectDetailView({
  project,
  onClose,
  onNext,
  onPrev,
}: ProjectDetailViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Capture wheel gestures for dual-axis scroll navigation
  useEffect(() => {
    const scrollContainer = scrollContainerRef.current;
    if (!scrollContainer) return;

    let lastScrollTime = 0;

    const handleWheel = (e: WheelEvent) => {
      // 1. If vertical scroll delta is dominant, transition between projects
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) + 10) {
        e.preventDefault();
        const now = Date.now();
        if (now - lastScrollTime < 1000) return; // Cooldown limit

        if (e.deltaY > 25) {
          onNext();
          lastScrollTime = now;
        } else if (e.deltaY < -25) {
          onPrev();
          lastScrollTime = now;
        }
      } else {
        // 2. If horizontal scroll delta is dominant, slide within the current project
        e.preventDefault();
        gsap.to(scrollContainer, {
          scrollLeft: scrollContainer.scrollLeft + e.deltaX * 1.2,
          duration: 0.6,
          ease: "power2.out",
          overwrite: "auto",
        });
      }
    };

    scrollContainer.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      scrollContainer.removeEventListener("wheel", handleWheel);
    };
  }, [onNext, onPrev]);

  // Entrance timelines
  useEffect(() => {
    document.body.style.overflow = "hidden";

    const ctx = gsap.context(() => {
      const tl = gsap.timeline();

      tl.set(".horizontal-slide", { x: 120, opacity: 0 });
      tl.set(".detail-title-char", { y: "100%" });

      tl.fromTo(
        containerRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.6, ease: "power2.out" }
      );

      tl.to(
        ".horizontal-slide",
        {
          x: 0,
          opacity: 1,
          duration: 1.2,
          stagger: 0.1,
          ease: "power4.out",
        },
        "-=0.2"
      );

      tl.to(
        ".detail-title-char",
        {
          y: "0%",
          duration: 0.8,
          stagger: 0.04,
          ease: "power3.out",
        },
        "-=0.8"
      );
    });

    return () => {
      document.body.style.overflow = "";
      ctx.revert();
    };
  }, [project.id]); // Re-run staggers when project transitions

  const handleClose = () => {
    gsap.to(".horizontal-slide", {
      x: 100,
      opacity: 0,
      duration: 0.8,
      stagger: 0.05,
      ease: "power3.in",
      onComplete: onClose,
    });
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const scrollContainer = scrollContainerRef.current;
      if (!scrollContainer) return;

      if (e.key === "Escape") {
        handleClose();
      } else if (e.key === "ArrowRight") {
        gsap.to(scrollContainer, {
          scrollLeft: scrollContainer.scrollLeft + 400,
          duration: 0.6,
          ease: "power2.out",
        });
      } else if (e.key === "ArrowLeft") {
        gsap.to(scrollContainer, {
          scrollLeft: scrollContainer.scrollLeft - 400,
          duration: 0.6,
          ease: "power2.out",
        });
      } else if (e.key === "ArrowDown") {
        onNext();
      } else if (e.key === "ArrowUp") {
        onPrev();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onNext, onPrev]);

  // Drag scroll support
  const dragStart = useRef(0);
  const scrollStart = useRef(0);
  const isDragging = useRef(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    dragStart.current = e.touches[0].clientX;
    const track = scrollContainerRef.current;
    if (track) scrollStart.current = track.scrollLeft;
    isDragging.current = true;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging.current) return;
    const deltaX = dragStart.current - e.touches[0].clientX;
    const track = scrollContainerRef.current;
    if (track) track.scrollLeft = scrollStart.current + deltaX;
  };

  const handleTouchEnd = () => {
    isDragging.current = false;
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

  useFocusTrap(containerRef, true);

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${project.title} details`}
      tabIndex={-1}
      className="fixed inset-x-0 top-0 z-50 h-[100dvh] w-full bg-white text-black selection:bg-[#C2A478] selection:text-black"
    >
      {/* Top action row */}
      <div className="absolute top-8 left-8 right-8 md:left-12 md:right-12 z-50 flex items-center justify-between">
        <button
          onClick={handleClose}
          className="flex items-center space-x-2 text-black/40 hover:text-[#C2A478] transition-colors rounded-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-[9px] font-bold tracking-[0.2em] uppercase">Back to roll</span>
        </button>

        <button
          onClick={handleClose}
          className="flex items-center space-x-2 text-black/50 hover:text-black transition-colors rounded-sm"
          aria-label="Close Project View"
        >
          <span className="text-[10px] font-bold tracking-[0.25em] uppercase">Close</span>
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Horizontal Scroll Track */}
      <div
        ref={scrollContainerRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="w-full h-full flex flex-row overflow-x-auto overflow-y-hidden scroll-smooth whitespace-nowrap select-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] cursor-grab"
      >
        {/* Reel 1: Text specifications */}
        <div className="horizontal-slide min-w-[85vw] md:min-w-[55vw] h-full flex flex-col justify-between p-8 md:p-20 shrink-0 relative bg-white border-r border-black/5">
          <div className="my-auto py-12 max-w-lg whitespace-normal">
            <div className="w-8 h-8 flex items-center justify-center border border-black/10 rounded mb-4">
              {renderEmblem(project.id)}
            </div>
            
            <span className="block text-[9px] font-bold tracking-[0.25em] text-[#C2A478] uppercase mb-2">
              {project.category || `${project.mainCategory} / ${project.subCategory}`}
            </span>

            {/* Title stagger characters */}
            <h1
              className="font-sans font-black tracking-tight leading-[0.9] uppercase mb-6"
              style={{ fontSize: "clamp(2rem, 5.5vw, 4.5rem)" }}
            >
              {project.title.split(" ").map((word, wIdx) => (
                <span key={wIdx} className="inline-block mr-3 overflow-hidden py-1">
                  {word.split("").map((char, cIdx) => (
                    <span key={cIdx} className="detail-title-char inline-block origin-bottom text-black">
                      {char}
                    </span>
                  ))}
                </span>
              ))}
            </h1>

            <span className="block text-[10px] font-medium tracking-[0.2em] text-black/50 uppercase mb-8">
              {project.location}
            </span>

            {/* Specs lists */}
            <div className="grid grid-cols-2 gap-x-8 gap-y-6 pt-8 border-t border-black/10 text-left">
              <div className="space-y-0.5">
                <span className="block text-[8px] font-bold tracking-[0.15em] text-black/35 uppercase">CLIENT</span>
                <span className="block text-xs font-black tracking-wider uppercase text-black">MONOLITH CORP</span>
              </div>
              <div className="space-y-0.5">
                <span className="block text-[8px] font-bold tracking-[0.15em] text-black/35 uppercase">TYPOLOGY</span>
                <span className="block text-xs font-black tracking-wider uppercase text-black">{project.category || project.mainCategory}</span>
              </div>
              <div className="space-y-0.5">
                <span className="block text-[8px] font-bold tracking-[0.15em] text-black/35 uppercase">SIZE M2</span>
                <span className="block text-xs font-black tracking-wider uppercase text-black">{project.stats[0]?.value || "1,200 M²"}</span>
              </div>
              <div className="space-y-0.5">
                <span className="block text-[8px] font-bold tracking-[0.15em] text-black/35 uppercase">STATUS</span>
                <span className="block text-xs font-black tracking-wider uppercase text-black">COMPLETED</span>
              </div>
            </div>
          </div>

          <div className="text-[9px] tracking-[0.25em] text-black/25 uppercase font-mono whitespace-normal">
            Drag to browse perspectives / Wheel Vertically to jump projects ↓
          </div>
        </div>

        {/* Reel 2: Fullscreen main hero image (16:9 corrected ratio) */}
        <div className="horizontal-slide min-w-[95vw] md:min-w-[80vw] h-full shrink-0 flex items-center justify-center bg-[#FDFDFD] border-r border-black/5">
          <div className="relative w-full h-full max-h-[85%] aspect-[3/2] overflow-hidden rounded border border-black/5 shadow-md">
            <Image
              src={project.mainImage}
              alt={project.title}
              fill
              sizes="(max-width: 1400px) 100vw, 1200px"
              priority
              className="object-cover w-full h-full pointer-events-none"
            />
          </div>
        </div>

        {/* Reel 3: Concept description */}
        <div className="horizontal-slide min-w-[80vw] md:min-w-[55vw] h-full flex flex-col justify-center p-8 md:p-20 shrink-0 bg-[#FBFBFB] border-r border-black/5">
          <div className="max-w-md whitespace-normal space-y-6">
            <h3 className="font-sans text-[10px] font-bold tracking-[0.3em] text-[#C2A478] uppercase pb-4 border-b border-black/5">
              THE DESIGN CONCEPT
            </h3>
            <p className="font-serif text-sm md:text-base text-black/80 leading-relaxed font-light">
              {project.longDescription}
            </p>
            <p className="font-sans text-xs text-black/50 leading-relaxed">
              Every detail has been calculated to minimize ecological footpaths while establishing a permanent dialogue with local topography. Materials remain raw, unpolished, and structural.
            </p>
          </div>
        </div>

        {/* Reel 4+: Gallery perspectives (16:9 ratio corrected) */}
        {project.gallery.slice(1).map((img, idx) => (
          <div
            key={idx}
            className="horizontal-slide min-w-[90vw] md:min-w-[75vw] h-full p-8 md:p-16 shrink-0 flex items-center justify-center bg-white border-r border-black/5"
          >
            <div className="w-full h-full max-h-[85%] aspect-[3/2] relative rounded overflow-hidden shadow-lg border border-black/5 bg-[#F7F7F7]">
              <Image
                src={img}
                alt={`${project.title} Perspective ${idx + 2}`}
                fill
                sizes="(max-width: 1400px) 100vw, 1100px"
                className="object-cover w-full h-full pointer-events-none"
              />
              <div className="absolute bottom-8 left-8 font-mono text-[9px] tracking-[0.25em] text-black/70 bg-white/90 px-4 py-2 backdrop-blur-sm rounded border border-black/5">
                PERSPECTIVE {(idx + 2).toString().padStart(2, "0")} / {project.gallery.length.toString().padStart(2, "0")}
              </div>
            </div>
          </div>
        ))}

        {/* Reel End: Horizontal Exit Block */}
        <div className="horizontal-slide min-w-[45vw] h-full flex flex-col justify-center items-center shrink-0 bg-[#FBFBFB] text-center">
          <div className="space-y-6">
            <h4 className="font-sans font-black tracking-widest text-[#C2A478] text-[10px] uppercase">
              End of Gallery
            </h4>
            <button
              onClick={handleClose}
              className="border border-black/15 px-6 py-3 rounded hover:bg-black hover:text-white transition-all duration-300 text-[10px] font-bold tracking-[0.25em] uppercase"
            >
              Return to roll
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
