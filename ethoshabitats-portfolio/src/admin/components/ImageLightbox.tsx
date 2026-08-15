"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

interface ImageLightboxProps {
  images: string[];
  index: number;
  onClose: () => void;
  onIndexChange: (index: number) => void;
  alt: string;
}

export default function ImageLightbox({
  images,
  index,
  onClose,
  onIndexChange,
  alt,
}: ImageLightboxProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const overlay = overlayRef.current;
    const image = imageRef.current;
    if (!overlay || !image) return;

    gsap.fromTo(
      overlay,
      { opacity: 0 },
      { opacity: 1, duration: 0.35, ease: "power2.out" },
    );
    gsap.fromTo(
      image,
      { opacity: 0, scale: 0.94 },
      { opacity: 1, scale: 1, duration: 0.45, ease: "power3.out" },
    );
  }, []);

  useEffect(() => {
    const image = imageRef.current;
    if (!image) return;
    gsap.fromTo(
      image,
      { opacity: 0.6, scale: 0.97 },
      { opacity: 1, scale: 1, duration: 0.35, ease: "power3.out" },
    );
  }, [index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && index > 0) onIndexChange(index - 1);
      if (e.key === "ArrowRight" && index < images.length - 1) onIndexChange(index + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, images.length, onClose, onIndexChange]);

  const goPrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (index > 0) onIndexChange(index - 1);
  };

  const goNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (index < images.length - 1) onIndexChange(index + 1);
  };

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[100] flex items-center justify-center"
      style={{ backgroundColor: "rgba(0,0,0,0.88)" }}
      onClick={onClose}
      role="dialog"
      aria-modal
      aria-label="Image viewer"
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        className="absolute top-5 right-6 z-10 grid h-8 w-8 place-items-center text-sm"
        style={{
          background: "var(--foreground)",
          color: "var(--background)",
          borderRadius: "50%",
        }}
        aria-label="Close"
      >
        ×
      </button>

      <div className="relative flex w-full h-full items-center justify-center">
        <button
          type="button"
          className="absolute left-0 top-0 h-full w-[25%] z-10 cursor-w-resize bg-transparent border-0"
          onClick={goPrev}
          aria-label="Previous image"
        />

        <div
          className="relative z-20 flex items-center justify-center px-4 md:px-12 max-w-[90vw] max-h-[85vh]"
          onClick={(e) => e.stopPropagation()}
        >
          <img
            ref={imageRef}
            src={images[index]}
            alt={`${alt} ${index + 1}`}
            className="max-h-[85vh] max-w-full object-contain select-none pointer-events-none"
            draggable={false}
          />
        </div>

        <button
          type="button"
          className="absolute right-0 top-0 h-full w-[25%] z-10 cursor-e-resize bg-transparent border-0"
          onClick={goNext}
          aria-label="Next image"
        />
      </div>

      {images.length > 1 && (
        <span
          className="absolute bottom-6 left-1/2 -translate-x-1/2 text-[10px] tabular-nums tracking-[0.3em] uppercase pointer-events-none z-20"
          style={{ color: "rgba(255,255,255,0.7)" }}
        >
          {String(index + 1).padStart(2, "0")} / {String(images.length).padStart(2, "0")}
        </span>
      )}
    </div>
  );
}
