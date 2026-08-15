"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";

interface LandingLoaderProps {
  onComplete: () => void;
}

export default function LandingLoader({ onComplete }: LandingLoaderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLDivElement>(null);
  const shineRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const mark = markRef.current;
    const shine = shineRef.current;
    if (!container || !mark || !shine) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => onComplete(),
      });

      tl.set(container, { autoAlpha: 1 });
      tl.set(mark, { opacity: 0, scale: 0.38 });
      tl.set(shine, { xPercent: -160 });

      tl.to(mark, {
        opacity: 1,
        scale: 1.22,
        duration: 1.65,
        ease: "power3.out",
      });

      tl.to(
        shine,
        {
          xPercent: 160,
          duration: 1.1,
          ease: "power2.inOut",
        },
        1.05,
      );

      tl.to(
        mark,
        {
          scale: 1.32,
          duration: 1.35,
          ease: "sine.inOut",
        },
        1.45,
      );

      tl.to(
        shine,
        {
          xPercent: -160,
          duration: 0,
        },
        2.25,
      );

      tl.to(
        shine,
        {
          xPercent: 160,
          duration: 0.9,
          ease: "power1.inOut",
        },
        2.3,
      );

      tl.to(
        container,
        {
          autoAlpha: 0,
          duration: 0.7,
          ease: "power2.inOut",
        },
        "+=0.2",
      );
    });

    return () => ctx.revert();
  }, [onComplete]);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
      aria-hidden="true"
    >
      <div
        ref={markRef}
        className="relative origin-center select-none w-[min(94vw,820px)] aspect-[3/1] overflow-hidden"
      >
        <Image
          src="/ethos-logo-clear.png"
          alt="ĒTHOS HABITATS"
          fill
          priority
          className="object-contain object-center"
          sizes="820px"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            WebkitMaskImage: "url(/ethos-logo-clear.png)",
            maskImage: "url(/ethos-logo-clear.png)",
            WebkitMaskSize: "contain",
            maskSize: "contain",
            WebkitMaskRepeat: "no-repeat",
            maskRepeat: "no-repeat",
            WebkitMaskPosition: "center",
            maskPosition: "center",
          }}
        >
          <span
            ref={shineRef}
            className="absolute inset-y-0 left-0 w-[55%] skew-x-[-22deg]"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.15) 22%, rgba(255,255,255,0.95) 50%, rgba(255,248,230,0.85) 58%, rgba(255,255,255,0.15) 78%, transparent 100%)",
              filter: "blur(1px)",
            }}
          />
        </div>
      </div>
    </div>
  );
}
