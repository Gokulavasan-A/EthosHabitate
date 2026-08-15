"use client";

import { useCallback, useEffect, useState } from "react";
import { type Project } from "@/data/projects";
import { MAIN_CATEGORIES, subcategoriesMap } from "@/data/categoryMap";
import { getCategories, getProjects } from "@/lib/api-client";
import { mapCmsProjectToPortfolio } from "@/lib/mapProject";
import type { CategoryItem } from "@/types/cms";
import LandingLoader from "@/components/LandingLoader";
import Navbar from "@/components/Navbar";
import Exhibition from "@/components/Exhibition";
import StudioView from "@/components/StudioView";
import TeamView from "@/components/TeamView";
import ContactView from "@/components/ContactView";
import SmoothScroll from "@/components/SmoothScroll";
import WhatsAppButton from "@/components/WhatsAppButton";

export default function Home() {
  const [isLoaderComplete, setIsLoaderComplete] = useState(false);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [activeCategory, setActiveCategory] = useState("");
  const [activeView, setActiveView] = useState<"exhibition" | "studio" | "team" | "contact">(
    "exhibition",
  );
  const [searchQuery, setSearchQuery] = useState("");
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

        // The CMS is the only source of projects. An empty response means the
        // studio has not published anything yet, and the exhibition says so —
        // it does not stand in placeholder work.
        const mapped = cmsProjects.map(mapCmsProjectToPortfolio);
        setProjects(mapped);

        const cats = [...cmsCategories].sort((a, b) => a.order - b.order);
        setCategories(cats);

        const preferred =
          mapped.find((p) => cats.some((c) => c.name === p.category))?.category ??
          cats[0]?.name ??
          "";
        setActiveCategory(preferred);
      })
      .catch(() => {
        if (cancelled) return;
        // API unreachable. Showing nothing is the honest outcome; the previous
        // behaviour was to substitute generated projects, which would have
        // presented invented work to visitors during an outage.
        setProjects([]);
        setCategories([]);
        setActiveCategory("");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleCategoryChange = (cat: string) => {
    setSearchQuery("");
    setActiveCategory(cat);
    setActiveView("exhibition");
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    if (query.trim()) setActiveView("exhibition");
  };

  return (
    // `w-screen` is 100vw, which on any desktop browser that reserves a
    // classic scrollbar gutter is wider than the space actually available —
    // that surplus is what pushed a horizontal scrollbar onto the page.
    <main className="relative min-h-screen w-full overflow-hidden text-black">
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

        {isLoaderComplete && (
          <Navbar
            isLoaderComplete={isLoaderComplete}
            categories={categories}
            activeCategory={activeCategory}
            onCategoryChange={handleCategoryChange}
            onNavigate={(view) => setActiveView(view)}
            searchQuery={searchQuery}
            onSearchChange={handleSearchChange}
          />
        )}

        <Exhibition
          projects={projects}
          isLoaderComplete={isLoaderComplete}
          activeCategory={activeCategory}
          searchQuery={searchQuery}
        />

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

      {isLoaderComplete && <WhatsAppButton />}
    </main>
  );
}
