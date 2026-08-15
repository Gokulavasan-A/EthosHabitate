"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import type { CategoryItem } from "@/types/cms";
import SketchFrame from "./SketchFrame";
import SketchUnderline from "./SketchUnderline";

interface NavbarProps {
  isLoaderComplete: boolean;
  categories: CategoryItem[];
  activeCategory: string;
  onCategoryChange: (cat: string) => void;
  onHamburgerClick: () => void;
}

export default function Navbar({
  isLoaderComplete,
  categories,
  activeCategory,
  onCategoryChange,
  onHamburgerClick,
}: NavbarProps) {
  const scrollerRef = useRef<HTMLElement>(null);
  const activeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (isLoaderComplete) {
      gsap.fromTo(
        ".nav-item",
        { opacity: 0, y: -12 },
        {
          opacity: 1,
          y: 0,
          duration: 0.9,
          stagger: 0.06,
          ease: "power3.out",
          delay: 0.15,
        },
      );
    }
  }, [isLoaderComplete, categories.length]);

  // Keep the active category chip in view when the list scrolls horizontally
  useEffect(() => {
    activeBtnRef.current?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [activeCategory]);

  const firstCategory = categories[0]?.name ?? "";

  return (
    <header className="sticky top-0 z-40 w-full px-2 pt-2 md:px-4 md:pt-3">
      <div className="relative mx-auto max-w-[1600px] bg-[#fdfcf9]/92 backdrop-blur-md rounded-[2px] shadow-[0_1px_24px_rgba(23,23,23,0.06)]">
        <SketchFrame cornerSize={16} cornerInset={5} />

        {/* Row 1: menu + brand + (desktop only) categories and status.
            The logo needs real width to stay legible, which leaves too
            little room for the category strip on a phone — so categories
            move to their own full-width row below on mobile instead of
            fighting the logo for space in a single cramped row. */}
        <div className="w-full flex items-center gap-3 md:gap-6 px-4 md:px-7 py-3 md:py-3.5">
          <div className="flex items-center gap-3 md:gap-5 shrink-0">
            <button
              onClick={onHamburgerClick}
              className={`flex flex-col justify-between w-6 h-4 cursor-pointer transition-opacity duration-700 rounded-sm ${
                isLoaderComplete
                  ? "opacity-100 pointer-events-auto"
                  : "opacity-0 pointer-events-none"
              }`}
              aria-label="Open Menu"
            >
              <span className="w-full h-[3px] bg-black rounded-sm" />
              <span className="w-full h-[3px] bg-black rounded-sm" />
              <span className="w-full h-[3px] bg-black rounded-sm" />
            </button>

            <button
              id="nav-logo-target"
              type="button"
              aria-label="ĒTHOS HABITATS home"
              onClick={() => firstCategory && onCategoryChange(firstCategory)}
              className={`relative h-11 w-[120px] md:h-[4.25rem] md:w-[240px] p-1 rounded-sm transition-opacity duration-500 ${
                isLoaderComplete
                  ? "opacity-100 pointer-events-auto"
                  : "opacity-0 pointer-events-none"
              }`}
            >
              <SketchFrame showBorder={false} cornerSize={10} cornerInset={2} />
              <Image
                src="/ethos-logo-clear.png"
                alt="ĒTHOS HABITATS"
                fill
                priority
                className="object-contain object-left drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]"
                sizes="240px"
              />
            </button>
          </div>

          {/* Categories — desktop only here; mobile gets its own row below */}
          <nav
            aria-label="Project categories"
            className={`hidden md:flex flex-1 min-w-0 items-center gap-8 overflow-x-auto whitespace-nowrap scroll-smooth select-none [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden transition-opacity duration-700 ${
              isLoaderComplete
                ? "opacity-100 pointer-events-auto"
                : "opacity-0 pointer-events-none"
            }`}
          >
            {categories.map((cat) => {
              const isActive = activeCategory === cat.name;
              return (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => onCategoryChange(cat.name)}
                  className={`nav-item shrink-0 text-[13px] font-bold tracking-[0.22em] uppercase transition-colors duration-300 relative py-1.5 rounded-sm ${
                    isActive
                      ? "text-black"
                      : "text-black/35 hover:text-black"
                  }`}
                >
                  {cat.name}
                  {isActive && <SketchUnderline />}
                </button>
              );
            })}
          </nav>

          <div className="md:hidden flex-1" />

        </div>

        {/* Row 2: mobile-only full-width category strip */}
        <nav
          ref={scrollerRef}
          aria-label="Project categories"
          className={`md:hidden flex items-center gap-5 px-4 pb-3 overflow-x-auto whitespace-nowrap scroll-smooth select-none [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden border-t border-black/[0.04] pt-2.5 transition-opacity duration-700 ${
            isLoaderComplete
              ? "opacity-100 pointer-events-auto"
              : "opacity-0 pointer-events-none"
          }`}
        >
          {categories.map((cat) => {
            const isActive = activeCategory === cat.name;
            return (
              <button
                key={cat._id}
                ref={isActive ? activeBtnRef : undefined}
                type="button"
                onClick={() => onCategoryChange(cat.name)}
                className={`nav-item shrink-0 text-[11px] font-bold tracking-[0.22em] uppercase transition-colors duration-300 relative py-1.5 rounded-sm ${
                  isActive ? "text-black" : "text-black/35 hover:text-black"
                }`}
              >
                {cat.name}
                {isActive && <SketchUnderline />}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
