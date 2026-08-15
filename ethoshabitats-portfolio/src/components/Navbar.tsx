"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Image from "next/image";
import gsap from "gsap";
import type { CategoryItem } from "@/types/cms";
import PencilFilter from "./header/PencilFilter";
import SketchHeaderBorders from "./header/SketchHeaderBorders";
import SketchVerticalSeparator from "./header/SketchVerticalSeparator";

interface NavbarProps {
  isLoaderComplete: boolean;
  categories: CategoryItem[];
  activeCategory: string;
  onCategoryChange: (cat: string) => void;
  onNavigate: (page: "team" | "contact") => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

function SearchIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle
        cx="10.5"
        cy="10.5"
        r="6.25"
        stroke="currentColor"
        strokeWidth={1.4}
        vectorEffect="non-scaling-stroke"
        filter="url(#pencil-header-filter)"
      />
      <path
        d="M15.2 15.2 L20 20"
        stroke="currentColor"
        strokeWidth={1.4}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        filter="url(#pencil-header-filter)"
      />
    </svg>
  );
}

function SketchUnderline({ active }: { active: boolean }) {
  return (
    <span
      className={`pointer-events-none absolute -bottom-0.5 left-0 h-[4px] w-full origin-left transition-transform duration-300 ease-in-out ${
        active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
      }`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 6" preserveAspectRatio="none" className="h-full w-full">
        <path
          d="M1 3.2 Q20 1.6 40 3.3 T99 3.4"
          stroke={active ? "rgba(23,23,23,0.75)" : "rgba(23,23,23,0.3)"}
          strokeWidth={1.2}
          fill="none"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          filter="url(#pencil-header-filter)"
        />
      </svg>
    </span>
  );
}

export default function Navbar({
  isLoaderComplete,
  categories,
  activeCategory,
  onCategoryChange,
  onNavigate,
  searchQuery,
  onSearchChange,
}: NavbarProps) {
  const activeBtnRef = useRef<HTMLButtonElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchPanelRef = useRef<HTMLDivElement | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchLabelId = useId();

  const reveal = isLoaderComplete
    ? "opacity-100 pointer-events-auto"
    : "opacity-0 pointer-events-none";

  const searchActive = searchQuery.trim().length > 0;
  const firstCategory = categories[0]?.name ?? "";

  useEffect(() => {
    if (!isLoaderComplete) return;
    gsap.fromTo(
      ".nav-item",
      { y: -6 },
      { y: 0, duration: 0.7, stagger: 0.04, ease: "power3.out", delay: 0.08 },
    );
  }, [isLoaderComplete, categories.length]);

  useEffect(() => {
    if (searchActive) return;
    activeBtnRef.current?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [activeCategory, searchActive]);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    onSearchChange("");
  }, [onSearchChange]);

  const openSearch = useCallback(() => {
    setSearchOpen(true);
    requestAnimationFrame(() => searchInputRef.current?.focus());
  }, []);

  useEffect(() => {
    if (!searchOpen) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeSearch();
    };

    const openedAt = Date.now();
    const onPointer = (e: PointerEvent) => {
      if (Date.now() - openedAt < 400) return;
      const panel = searchPanelRef.current;
      const target = e.target as Node | null;
      if (panel && target && !panel.contains(target)) closeSearch();
    };

    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [searchOpen, closeSearch]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
  };

  return (
    // On a phone held in landscape the three stacked rows come to ~180px of a
    // 375px-tall viewport. Pinned, that is half the screen permanently spent
    // on chrome, so on short viewports the sheet scrolls away with the page
    // instead.
    <header className="sticky top-0 z-40 w-full px-3 pt-3 sm:px-5 md:pt-4 animate-[headerIn_0.7s_ease-out] [@media(max-height:520px)]:static">
      <PencilFilter />

      <div className="relative mx-auto max-w-[1600px] overflow-visible bg-[#fdfcf9]">
        <SketchHeaderBorders />

        {/* The single-row drafting-sheet header needs room for the logo plate,
            every category and the Team/Contact/Search group. At the old `md`
            (768px) switch a tablet had to fit all three in 768px and the
            category strip was clipped mid-word — so the stacked layout now
            holds until `lg`. */}
        <div className="relative z-10 flex flex-col lg:h-[88px] lg:flex-row lg:items-stretch">
          {/* Logo */}
          <button
            id="nav-logo-target"
            type="button"
            aria-label="ĒTHOS HABITATS home"
            onClick={() => {
              closeSearch();
              if (firstCategory) onCategoryChange(firstCategory);
            }}
            className={`relative flex h-16 w-full shrink-0 items-center justify-center bg-[#E8EEDC] lg:h-auto lg:w-[220px] ${reveal}`}
          >
            <span className="relative block h-[56px] w-[168px] lg:h-[72px] lg:w-[200px]">
              <Image
                src="/ethos-logo-clear.png"
                alt="ĒTHOS HABITATS"
                fill
                priority
                className="object-contain object-center"
                sizes="240px"
              />
            </span>
          </button>

          <SketchVerticalSeparator className="hidden lg:block" />

          {/* Categories — vertically and horizontally centered */}
          <nav
            aria-label="Project categories"
            // The strip scrolls sideways when the categories outgrow it. The
            // edge mask sits inside the 24px padding, so it never dims a label
            // that is fully in view — it only softens whatever is being cut
            // off, which is the cue that there is more to swipe to.
            className={`relative min-w-0 flex-1 overflow-x-auto overscroll-x-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [mask-image:linear-gradient(to_right,transparent_0,black_18px,black_calc(100%-18px),transparent_100%)] ${reveal} ${
              searchActive ? "opacity-40" : ""
            }`}
          >
            <div className="flex h-12 min-w-full w-max items-center justify-center gap-7 px-6 lg:h-full lg:gap-9">
              {categories.map((cat) => {
                const isActive = !searchActive && activeCategory === cat.name;
                return (
                  <button
                    key={cat._id}
                    ref={isActive ? activeBtnRef : undefined}
                    type="button"
                    onClick={() => {
                      closeSearch();
                      onCategoryChange(cat.name);
                    }}
                    aria-current={isActive ? "true" : undefined}
                    // `before` stretches the touch target to ~44px without
                    // moving the sketch underline away from the baseline.
                    className={`nav-item group relative shrink-0 py-1 text-[11px] font-light tracking-[0.2em] uppercase transition-colors duration-300 before:absolute before:-inset-y-3 before:inset-x-0 before:content-[''] ${
                      isActive
                        ? "text-[#171717]"
                        : "text-[#171717]/40 hover:text-[#171717]"
                    }`}
                  >
                    {cat.name}
                    <SketchUnderline active={isActive} />
                  </button>
                );
              })}
            </div>
          </nav>

          <SketchVerticalSeparator className="hidden lg:block" />

          {/* Team / Contact / Search */}
          <div
            ref={searchPanelRef}
            className={`flex h-12 shrink-0 items-center justify-end gap-1 px-3 lg:h-auto lg:px-4 ${reveal}`}
          >
            <div
              className={`flex items-center overflow-hidden transition-all duration-300 ease-in-out ${
                searchOpen
                  ? "max-w-0 opacity-0 pointer-events-none"
                  : "max-w-[220px] opacity-100"
              }`}
            >
              <button
                type="button"
                onClick={() => onNavigate("team")}
                className="group relative px-2.5 py-1 text-[11px] font-light tracking-[0.18em] uppercase text-[#171717]/45 transition-colors duration-300 hover:text-[#171717] before:absolute before:-inset-y-3 before:inset-x-0 before:content-['']"
              >
                Team
                <SketchUnderline active={false} />
              </button>
              <span className="mx-1 h-3.5 w-px bg-[#171717]/15" aria-hidden />
              <button
                type="button"
                onClick={() => onNavigate("contact")}
                className="group relative px-2.5 py-1 text-[11px] font-light tracking-[0.18em] uppercase text-[#171717]/45 transition-colors duration-300 hover:text-[#171717] before:absolute before:-inset-y-3 before:inset-x-0 before:content-['']"
              >
                Contact
                <SketchUnderline active={false} />
              </button>
            </div>

            <form
              onSubmit={handleSearchSubmit}
              className={`flex items-center gap-2 transition-all duration-300 ease-in-out ${
                searchOpen ? "w-[min(220px,62vw)] lg:w-[220px]" : "w-11 lg:w-9"
              }`}
              role="search"
              aria-labelledby={searchLabelId}
            >
              <span id={searchLabelId} className="sr-only">
                Search projects
              </span>
              <button
                type="button"
                onClick={() => (searchOpen ? searchInputRef.current?.focus() : openSearch())}
                className="flex h-11 w-11 shrink-0 items-center justify-center text-[#171717]/50 transition-colors hover:text-[#171717] lg:h-9 lg:w-9"
                aria-label={searchOpen ? "Focus search" : "Open search"}
              >
                <SearchIcon className="h-5 w-5" />
              </button>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search projects..."
                // 16px on touch widths: anything smaller makes iOS Safari zoom
                // the whole page in on focus, which reads as the header
                // breaking apart.
                className={`min-w-0 flex-1 border-b border-[#171717]/20 bg-transparent py-1 text-[16px] font-light text-[#171717] outline-none placeholder:text-[#171717]/30 lg:text-[13px] ${
                  searchOpen ? "opacity-100" : "pointer-events-none w-0 opacity-0"
                }`}
                autoComplete="off"
                tabIndex={searchOpen ? 0 : -1}
              />
            </form>
          </div>
        </div>
      </div>
    </header>
  );
}
