"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import gsap from "gsap";
import { useFocusTrap } from "@/lib/useFocusTrap";
import SketchFrame from "./SketchFrame";

interface HamburgerMenuProps {
  onClose: () => void;
  onNavigate: (page: "studio" | "team" | "contact") => void;
}

export default function HamburgerMenu({ onClose, onNavigate }: HamburgerMenuProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.body.style.overflow = "hidden";

    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      tl.fromTo(
        containerRef.current,
        { x: "-100%", opacity: 0.95 },
        { x: "0%", opacity: 1, duration: 1.0, ease: "power4.out" }
      );

      tl.fromTo(
        ".menu-link",
        { y: 60, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, stagger: 0.1, ease: "power3.out" },
        "-=0.5"
      );
    });

    return () => {
      document.body.style.overflow = "";
      ctx.revert();
    };
  }, []);

  const handleClose = () => {
    gsap.to(containerRef.current, {
      x: "-100%",
      opacity: 0.95,
      duration: 0.8,
      ease: "power4.inOut",
      onComplete: onClose,
    });
  };

  const handleLinkClick = (page: "studio" | "team" | "contact") => {
    gsap.to(containerRef.current, {
      x: "-100%",
      opacity: 0.95,
      duration: 0.6,
      ease: "power3.inOut",
      onComplete: () => {
        onNavigate(page);
        onClose();
      }
    });
  };

  useFocusTrap(containerRef, true, handleClose);

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="Main menu"
      tabIndex={-1}
      className="fixed inset-x-0 top-0 z-50 h-[100dvh] w-full overflow-y-auto bg-[#0B0B0B] text-white flex flex-col justify-between p-6 md:p-24 selection:bg-[#C2A478] selection:text-black"
    >
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-white/5 pb-8">
        <span className="relative px-2.5 py-1.5 text-[10px] font-bold tracking-[0.3em] text-[#C2A478] uppercase">
          <SketchFrame showBorder={false} color="rgba(194,164,120,0.55)" cornerSize={9} cornerInset={2} />
          Menu
        </span>
        <button
          onClick={handleClose}
          className="flex items-center space-x-2 text-white/50 hover:text-white transition-colors duration-300 rounded-sm"
        >
          <span className="text-[10px] font-bold tracking-[0.2em] uppercase">Close</span>
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Navigation Links */}
      <div className="my-auto max-w-4xl w-full mx-auto flex flex-col space-y-8 md:space-y-12">
        {[
          { id: "studio", label: "ABOUT STUDIO" },
          { id: "team", label: "OUR TEAM" },
          { id: "contact", label: "CONTACT" }
        ].map((link, idx) => (
          <div key={link.id} className="overflow-hidden py-2">
            <button
              onClick={() => handleLinkClick(link.id as any)}
              className="menu-link font-sans font-black tracking-tight text-4xl md:text-7xl uppercase text-left text-white hover:text-[#C2A478] transition-colors duration-300 block rounded-sm"
            >
              {link.label}
            </button>
          </div>
        ))}
      </div>

      {/* Footer minimal signature */}
      <footer className="py-8 text-left text-[9px] tracking-[0.25em] text-white/20 uppercase border-t border-white/5 max-w-4xl mx-auto w-full">
        ethoshabitats Studio © 2026. All Rights Reserved.
      </footer>
    </div>
  );
}
