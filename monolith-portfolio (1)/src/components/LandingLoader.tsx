"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";

interface LandingLoaderProps {
  onComplete: () => void;
}

export default function LandingLoader({ onComplete }: LandingLoaderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const logo = logoRef.current;
    const container = containerRef.current;
    if (!logo || !container) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          onComplete();
        },
      });

      // Keep loader overlay transparent so the site's fixed background stays visible
      tl.set(container, { backgroundColor: "transparent" });
      tl.set(logo, { x: 0, y: 0, scale: 1, opacity: 0 });

      tl.to(logo, {
        opacity: 1,
        duration: 1.2,
        ease: "power3.out",
      });

      tl.to(
        logo,
        {
          scale: 1.05,
          duration: 1.6,
          ease: "sine.inOut",
        },
        0.2
      );

      const getTargetCoords = () => {
        const targetEl = document.getElementById("nav-logo-target");
        if (targetEl) {
          const rect = targetEl.getBoundingClientRect();
          const logoRect = logo.getBoundingClientRect();

          const x = rect.left + rect.width / 2 - window.innerWidth / 2;
          const y = rect.top + rect.height / 2 - window.innerHeight / 2;
          const scale = rect.width / Math.max(logoRect.width, 1);

          return { x, y, scale };
        }

        const isMobile = window.innerWidth < 768;
        return {
          x: isMobile ? -(window.innerWidth / 2 - 56) : -(window.innerWidth / 2 - 80),
          y: isMobile ? -(window.innerHeight / 2 - 36) : -(window.innerHeight / 2 - 44),
          scale: 0.22,
        };
      };

      tl.to(
        logo,
        {
          x: () => getTargetCoords().x,
          y: () => getTargetCoords().y,
          scale: () => getTargetCoords().scale,
          duration: 1.4,
          ease: "power4.inOut",
        },
        "+=0.25"
      );
    });

    return () => ctx.revert();
  }, [onComplete]);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-transparent pointer-events-none"
    >
      <div
        ref={logoRef}
        className="relative select-none origin-center w-[min(72vw,420px)] aspect-[3/1]"
      >
        <Image
          src="/ethos-logo.png"
          alt="ĒTHOS HABITATS"
          fill
          priority
          className="object-contain"
          sizes="420px"
        />
      </div>
    </div>
  );
}
