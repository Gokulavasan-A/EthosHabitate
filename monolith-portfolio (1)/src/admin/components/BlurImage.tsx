"use client";

import { useRef, useState } from "react";

interface BlurImageProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  onClick?: () => void;
}

// Cached/fast-loading images can fire `onLoad` before the browser ever
// paints the initial blurred frame, collapsing the blur-up transition to
// nothing. Holding the reveal back until at least this long after mount
// guarantees the effect is always visible.
const MIN_BLUR_DURATION = 450;

export default function BlurImage({
  src,
  alt,
  className = "",
  imgClassName = "",
  onClick,
}: BlurImageProps) {
  const [loaded, setLoaded] = useState(false);
  const mountTime = useRef<number>(performance.now());
  const revealed = useRef(false);

  const handleLoad = () => {
    if (revealed.current) return;
    revealed.current = true;
    const elapsed = performance.now() - mountTime.current;
    const remaining = Math.max(0, MIN_BLUR_DURATION - elapsed);
    setTimeout(() => setLoaded(true), remaining);
  };

  return (
    <div
      className={`relative overflow-hidden ${className} ${onClick ? "cursor-zoom-in" : ""}`}
      style={{
        background: loaded ? "transparent" : "var(--surface-2)",
      }}
      onClick={onClick}
      onKeyDown={onClick ? (e) => e.key === "Enter" && onClick() : undefined}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      {!loaded && (
        <div
          className="absolute inset-0 animate-pulse pointer-events-none"
          style={{ background: "var(--surface)" }}
        />
      )}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={handleLoad}
        style={{
          opacity: loaded ? 1 : 0,
          filter: loaded ? "blur(0px)" : "blur(20px)",
          transform: loaded ? "scale(1)" : "scale(1.06)",
          transition: "opacity 0.6s ease, filter 0.7s ease, transform 0.7s ease",
        }}
        className={`h-full object-cover ${imgClassName}`}
      />
    </div>
  );
}
