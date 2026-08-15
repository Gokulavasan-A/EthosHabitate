"use client";

import { useCallback, useEffect, useState } from "react";
import { getFallbackProjects, type Project } from "@/data/projects";
import { MAIN_CATEGORIES, subcategoriesMap } from "@/data/categoryMap";
import { getCategories, getProjects } from "@/lib/api-client";
import { mapCmsProjectToPortfolio } from "@/lib/mapProject";
import type { CategoryItem } from "@/types/cms";
import LandingLoader from "@/components/LandingLoader";
import Navbar from "@/components/Navbar";
import Exhibition from "@/components/Exhibition";
import HamburgerMenu from "@/components/HamburgerMenu";
import StudioView from "@/components/StudioView";
import TeamView from "@/components/TeamView";
import ContactView from "@/components/ContactView";
import SmoothScroll from "@/components/SmoothScroll";

function categoriesFromProjects(projects: Project[]): CategoryItem[] {
  const seen = new Set<string>();
  const list: CategoryItem[] = [];
  for (const p of projects) {
    if (!p.category || seen.has(p.category)) continue;
    seen.add(p.category);
    list.push({
      _id: p.category,
      name: p.category,
      order: list.length,
      iconId: "home",
    });
  }
  return list;
}

export default function Home() {
  const [isLoaderComplete, setIsLoaderComplete] = useState(false);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [activeCategory, setActiveCategory] = useState("");
  const [activeView, setActiveView] = useState<"exhibition" | "studio" | "team" | "contact">(
    "exhibition",
  );
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);

  const handleLoaderComplete = useCallback(() => {
    setIsLoaderComplete(true);
  }, []);

  useEffect(() => {
    if (isLoaderComplete) {
      const resetScroll = () => {
        window.scrollTo(0, 0);
        const win = window as any;
        if (win.lenis) {
          win.lenis.scrollTo(0, { immediate: true });
        }
      };
      resetScroll();
      requestAnimationFrame(resetScroll);
      setTimeout(resetScroll, 50);
      setTimeout(resetScroll, 100);
    }
  }, [isLoaderComplete]);

  useEffect(() => {
    let cancelled = false;

    Promise.all([getProjects(), getCategories()])
      .then(([cmsProjects, cmsCategories]) => {
        if (cancelled) return;

        let mapped: Project[];
        if (!cmsProjects.length) {
          mapped = getFallbackProjects();
        } else {
          mapped = cmsProjects.map(mapCmsProjectToPortfolio);
        }
        setProjects(mapped);

        const cats =
          cmsCategories.length > 0
            ? [...cmsCategories].sort((a, b) => a.order - b.order)
            : categoriesFromProjects(mapped);

        setCategories(cats);

        const preferred =
          mapped.find((p) => cats.some((c) => c.name === p.category))?.category ??
          cats[0]?.name ??
          "";
        setActiveCategory(preferred);
      })
      .catch(() => {
        if (cancelled) return;
        const mapped = getFallbackProjects();
        setProjects(mapped);
        const cats = categoriesFromProjects(mapped);
        setCategories(cats);
        setActiveCategory(cats[0]?.name ?? "");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleCategoryChange = (cat: string) => {
    setActiveCategory(cat);
    setActiveView("exhibition");
  };

  return (
    <main className="relative min-h-screen w-screen overflow-hidden text-black">
      <noscript>
        <div style={{ padding: "2rem", maxWidth: "48rem" }}>
          <h1>ĒTHOS HABITATS</h1>
          <p>
            Social responsible architecture — an exhibition of brutalist and
            luxury-minimal architectural, interior, landscape, planning, and
            product design work.
          </p>
          {MAIN_CATEGORIES.map((cat) => (
            <section key={cat}>
              <h2>{cat}</h2>
              <p>{subcategoriesMap[cat].join(", ")}</p>
            </section>
          ))}
          <p>Enable JavaScript to browse the full interactive exhibition.</p>
        </div>
      </noscript>
      <SmoothScroll>
        {!isLoaderComplete && (
          <LandingLoader onComplete={handleLoaderComplete} />
        )}

        <Navbar
          isLoaderComplete={isLoaderComplete}
          categories={categories}
          activeCategory={activeCategory}
          onCategoryChange={handleCategoryChange}
          onHamburgerClick={() => setIsMenuOpen(true)}
        />

        <Exhibition
          projects={projects}
          isLoaderComplete={isLoaderComplete}
          activeCategory={activeCategory}
        />

        {isMenuOpen && (
          <HamburgerMenu
            onClose={() => setIsMenuOpen(false)}
            onNavigate={(view) => setActiveView(view)}
          />
        )}

        {activeView === "studio" && (
          <StudioView onClose={() => setActiveView("exhibition")} />
        )}

        {activeView === "team" && (
          <TeamView onClose={() => setActiveView("exhibition")} />
        )}

        {activeView === "contact" && (
          <ContactView onClose={() => setActiveView("exhibition")} />
        )}
      </SmoothScroll>
    </main>
  );
}
