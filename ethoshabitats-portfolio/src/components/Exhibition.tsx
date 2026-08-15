"use client";

import { useEffect, useRef, useState } from "react";
import { Project } from "@/data/projects";
import ProjectSlide from "./ProjectSlide";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Register ScrollTrigger
gsap.registerPlugin(ScrollTrigger);

interface ExhibitionProps {
  projects: Project[];
  isLoaderComplete: boolean;
  activeCategory: string;
  searchQuery?: string;
}

export default function Exhibition({
  projects,
  isLoaderComplete,
  activeCategory,
  searchQuery = "",
}: ExhibitionProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [expandedProjectIds, setExpandedProjectIds] = useState<string[]>([]);

  // Local state to coordinate rollup/rolldown animations
  const [displayedProjects, setDisplayedProjects] = useState<Project[]>([]);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const isSearching = trimmedQuery.length > 0;

  const projectMatchesQuery = (project: Project, query: string) =>
    project.title.toLowerCase().includes(query);

  // Desktop de-emphasises the film roll slightly so it reads as a receding
  // stack. Below 1024px that same shrink just costs 15% of an already narrow
  // screen — cards rendered 319px wide on a 375px phone, with dead gutters
  // and every label 15% smaller than designed — so small screens stay at
  // true size. ProjectSlide divides by this value for its expand
  // counter-scale, so the two must stay in step; keep it the single source.
  const [ambientScale, setAmbientScale] = useState(1);

  useEffect(() => {
    const apply = () => setAmbientScale(window.innerWidth >= 1024 ? 0.85 : 1);
    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, []);

  // Search ignores category tabs and matches project titles only.
  const filtered = isSearching
    ? projects.filter((p) => projectMatchesQuery(p, trimmedQuery))
    : projects.filter((p) => p.category === activeCategory);
  const filteredKey = filtered.map((p) => p.id).join(",");
  const displayedKey = displayedProjects.map((p) => p.id).join(",");
  const visibleProjects = isSearching ? filtered : displayedProjects;

  // Tracks the most recently requested filter so an in-flight rollup timeout
  // from an earlier (superseded) category switch can detect it's stale and
  // skip applying its now-outdated project list. Updated in an effect
  // (rather than during render) — effects always flush before a
  // browser-scheduled setTimeout callback can fire, so the "latest" value
  // is still guaranteed fresh by the time any pending timeout runs.
  const latestFilteredKeyRef = useRef(filteredKey);
  useEffect(() => {
    latestFilteredKeyRef.current = filteredKey;
  }, [filteredKey]);

  // Initial load sync — only when the loader finishes and we have nothing shown yet
  useEffect(() => {
    if (!isLoaderComplete || displayedProjects.length > 0) return;
    if (filtered.length === 0) return;
    setDisplayedProjects(filtered);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync once from current filter snapshot
  }, [isLoaderComplete, filteredKey]);

  // Instant swap while typing — skip rollup so search feels immediate.
  useEffect(() => {
    if (!isLoaderComplete || !isSearching) return;
    if (displayedKey === filteredKey) return;
    gsap.killTweensOf(".project-card-container");
    gsap.set(".project-card-container", {
      clearProps: "height,opacity,marginTop,marginBottom,paddingTop,paddingBottom",
    });
    setDisplayedProjects(filtered);
    setExpandedProjectIds([]);
    setIsTransitioning(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed by search filter identity
  }, [isSearching, filteredKey, isLoaderComplete]);

  // Rollup transition when category filters change (not during search)
  useEffect(() => {
    if (!isLoaderComplete || isSearching) return;

    if (displayedKey === filteredKey) return;

    if (displayedProjects.length === 0) {
      setDisplayedProjects(filtered);
      return;
    }

    setIsTransitioning(true);

    // Rollup existing project cards (Quick rollup)
    gsap.to(".project-card-container", {
      height: 0,
      opacity: 0,
      marginTop: 0,
      marginBottom: 0,
      paddingTop: 0,
      paddingBottom: 0,
      duration: 0.5,
      stagger: 0.02,
      ease: "power3.inOut",
      onComplete: () => {
        // Intentional 1-second pause before rolling down new projects
        const requestedKey = filteredKey;
        const requestedProjects = filtered;
        setTimeout(() => {
          // A newer category switch superseded this one while we were
          // waiting — let that switch's own timeout apply instead.
          if (latestFilteredKeyRef.current !== requestedKey) return;
          setDisplayedProjects(requestedProjects);
          setExpandedProjectIds([]);
        }, 1000);
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed by filter/display identity
  }, [activeCategory, filteredKey, isLoaderComplete, isSearching]);

  // Rolldown transition trigger when local displayedProjects update
  useEffect(() => {
    if (displayedProjects.length === 0 || !isTransitioning) {
      ScrollTrigger.refresh();
      return;
    }

    // Rolldown cards with stagger reveal (Quick and smooth)
    gsap.fromTo(
      ".project-card-container",
      {
        height: 0,
        opacity: 0,
        marginTop: 0,
        marginBottom: 0,
        paddingTop: 0,
        paddingBottom: 0,
      },
      {
        height: "auto",
        opacity: 1,
        marginTop: "",
        marginBottom: "",
        paddingTop: "",
        paddingBottom: "",
        duration: 0.6,
        stagger: 0.03,
        ease: "power2.out",
        onComplete: () => {
          setIsTransitioning(false);
          setTimeout(() => {
            ScrollTrigger.refresh();
          }, 200);
        },
      }
    );
  }, [displayedProjects]);
  // Bjarke Ingels Group (BIG) portfolio scroll-zoom and project expansion animation
  useEffect(() => {
    if (!isLoaderComplete || !listRef.current) return;

    const listEl = listRef.current;
    const isDesktop = window.innerWidth >= 1024;
    // Baseline the list rests at; fast scrolling (below) dips under it and
    // springs back. Driven by the `ambientScale` state so mobile stays at
    // true size and ProjectSlide's counter-scale can't drift out of step.
    const defaultScale = ambientScale;

    // Expanding/collapsing a single card is handled entirely by that
    // ProjectSlide itself (height transition + FLIP image zoom) — the list
    // container's own scroll-driven zoom should keep running unaffected, so
    // only the clicked card visibly enlarges and every sibling, plus the
    // scroll-zoom motion, stays exactly as it was.
    gsap.set(listEl, {
      transformOrigin: "50% 0%"
    });

    gsap.to(listEl, {
      scale: defaultScale,
      transformOrigin: "50% 0%",
      duration: 1.2,
      ease: "power3.out",
      overwrite: "auto"
    });

    if (!isDesktop) return;

    let activeTween: gsap.core.Tween | null = null;
    let stopTimeout: NodeJS.Timeout | null = null;

    const trigger = ScrollTrigger.create({
      onUpdate: (self) => {
        const velocity = self.getVelocity();
        const progress = self.progress;

        // Shift originY relative to viewport scroll progress
        gsap.set(listEl, {
          transformOrigin: `50% ${progress * 100}%`
        });

        // Zoom out more (scale down) when scrolling fast
        const n = Math.min(Math.abs(velocity) / 2500, 1);
        const targetScale = defaultScale - 0.132 * n;

        if (activeTween) activeTween.kill();
        activeTween = gsap.to(listEl, {
          scale: targetScale,
          duration: 0.6,
          ease: "power2.out",
          overwrite: "auto"
        });

        // Return to defaultScale when scrolling stops
        if (stopTimeout) clearTimeout(stopTimeout);
        stopTimeout = setTimeout(() => {
          if (activeTween) activeTween.kill();
          activeTween = gsap.to(listEl, {
            scale: defaultScale,
            duration: 1.2,
            ease: "power3.out",
            overwrite: "auto"
          });
        }, 150);
      }
    });

    return () => {
      trigger.kill();
      if (activeTween) activeTween.kill();
      if (stopTimeout) clearTimeout(stopTimeout);
    };
    // expandedProjectIds is intentionally excluded — expanding/collapsing a
    // single card must not recreate the ScrollTrigger or snap the list's
    // scale; see the comment above for why.
  }, [isLoaderComplete, displayedKey, isTransitioning, ambientScale, isSearching]);
  const handleExpand = (projectId: string) => {
    setExpandedProjectIds((prev) => [...prev, projectId]);
    setTimeout(() => {
      ScrollTrigger.refresh();
    }, 850);
  };

  const handleCollapse = (projectId: string) => {
    setExpandedProjectIds((prev) => prev.filter((id) => id !== projectId));
    setTimeout(() => {
      ScrollTrigger.refresh();
    }, 850);
  };

  return (
    <div
      ref={containerRef}
      className={`w-full min-h-screen bg-transparent pt-[28px] md:pt-[36px] pb-20 transition-opacity duration-[1.2s] ${
        isLoaderComplete ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Film roll stack — capped width so cards keep their proportions
          (card size, image ratio, text size) on very wide monitors instead
          of stretching edge-to-edge and going out of balance. */}
      <div ref={listRef} className="flex flex-col space-y-2 origin-center max-w-[1000px] mx-auto">
        {visibleProjects.length > 0 ? (
          visibleProjects.map((project, index) => (
            <ProjectSlide
              key={project.id}
              project={project}
              index={index}
              isExpanded={expandedProjectIds.includes(project.id)}
              hasAnyExpanded={expandedProjectIds.length > 0}
              onExpand={() => handleExpand(project.id)}
              onCollapse={() => handleCollapse(project.id)}
              ambientScale={ambientScale}
            />
          ))
        ) : (
          <div className="w-full text-center py-24 text-black/35 font-mono text-xs uppercase tracking-[0.2em] animate-pulse">
            {isSearching
              ? `No projects match “${searchQuery.trim()}”`
              : `No structures in ${activeCategory || "this category"}`}
          </div>
        )}
      </div>
    </div>
  );
}
