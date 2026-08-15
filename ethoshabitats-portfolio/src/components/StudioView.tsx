"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import gsap from "gsap";
import { useFocusTrap } from "@/lib/useFocusTrap";
import SketchFrame from "./SketchFrame";

interface StudioViewProps {
  onClose: () => void;
}

export default function StudioView({ onClose }: StudioViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.body.style.overflow = "hidden";

    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      tl.fromTo(
        containerRef.current,
        { y: "100%", opacity: 0.8 },
        { y: "0%", opacity: 1, duration: 1.2, ease: "power4.out" }
      );

      tl.fromTo(
        ".studio-animate",
        { y: 40, opacity: 0 },
        { y: 0, opacity: 1, duration: 1.0, stagger: 0.1, ease: "power3.out" },
        "-=0.6"
      );
    });

    return () => {
      document.body.style.overflow = "";
      ctx.revert();
    };
  }, []);

  const handleClose = () => {
    gsap.to(containerRef.current, {
      y: "100%",
      opacity: 0.8,
      duration: 0.8,
      ease: "power4.inOut",
      onComplete: onClose,
    });
  };

  useFocusTrap(containerRef, true, handleClose);

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="About the studio"
      tabIndex={-1}
      data-lenis-prevent
      className="website-background fixed inset-x-0 top-0 z-50 h-[100dvh] w-full text-black overflow-y-auto overscroll-contain flex flex-col justify-between p-6 md:p-24 selection:bg-[#C2A478] selection:text-black"
    >
      {/* Top Header */}
      <div className="flex items-center justify-between studio-animate border-b border-black/5 pb-8">
        <span className="relative px-2.5 py-1.5 text-[10px] font-bold tracking-[0.3em] text-[#C2A478] uppercase">
          <SketchFrame showBorder={false} color="rgba(194,164,120,0.6)" cornerSize={9} cornerInset={2} />
          About the Studio
        </span>
        <button
          onClick={handleClose}
          className="flex items-center space-x-2 text-black/50 hover:text-black transition-colors duration-300 rounded-sm"
          data-cursor="close"
        >
          <span className="text-[10px] font-bold tracking-[0.2em] uppercase">Close</span>
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Philosophy (Swiss Grid Layout) */}
      <div className="my-auto py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 max-w-7xl mx-auto w-full">
        <div className="lg:col-span-4 space-y-8">
          <h2 className="studio-animate font-sans font-black tracking-tight leading-none text-black uppercase text-4xl md:text-6xl">
            THE
            <br />
            ETHOS
            <br />
            HABITATS.
          </h2>
          <div className="studio-animate w-16 h-[2px] bg-[#C2A478]" />
        </div>

        <div className="lg:col-span-8 space-y-8">
          <p className="studio-animate font-serif text-lg md:text-2xl text-black/80 leading-relaxed font-light">
            We believe in architecture as a geological event. Permanent, silent, unyielding. 
            By merging brutalist spatial geometry with high-end minimal luxury, we design spaces that 
            reframe the dialogue between landscape, structure, and light.
          </p>
          <p className="studio-animate font-sans text-sm md:text-base text-black/50 leading-relaxed max-w-2xl">
            Founded in Tokyo, we operate as a multidisciplinary cohort of architects, engineers, and digital artists. 
            Our work spans across harsh climatic contexts, creating resilient shelters and pavilions that 
            articulate raw materiality and human contemplation.
          </p>
        </div>
      </div>

      {/* Stats Board */}
      <div className="studio-animate grid grid-cols-2 md:grid-cols-4 gap-8 border-t border-black/5 pt-12 max-w-7xl mx-auto w-full">
        {[
          { label: "Est. Year", value: "2018" },
          { label: "Studio Locations", value: "Oslo / Tokyo" },
          { label: "Completed Exhibition", value: "14 Projects" },
          { label: "Global Citations", value: "8 Awards" },
        ].map((stat, i) => (
          <div key={i} className="space-y-1">
            <span className="block text-[9px] font-bold tracking-[0.25em] text-black/35 uppercase">{stat.label}</span>
            <span className="block text-base font-bold tracking-wide text-black">{stat.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
