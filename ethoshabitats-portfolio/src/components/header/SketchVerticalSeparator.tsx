"use client";

import { useId } from "react";

interface SketchVerticalSeparatorProps {
  /** When true, the stroke fades out around 72% height instead of reaching the bottom. */
  halfDraw?: boolean;
  className?: string;
  color?: string;
}

/**
 * Intermediate column divider — single wobbly vertical stroke that starts and
 * ends exactly inside the header boundaries (no corner overshoot).
 */
export default function SketchVerticalSeparator({
  halfDraw = false,
  className = "",
  color = "rgba(23,23,23,0.35)",
}: SketchVerticalSeparatorProps) {
  const uid = useId().replace(/:/g, "");
  const gradientId = `sketch-half-draw-${uid}`;
  const d = halfDraw
    ? "M 4 0 L 4.2 25 Q 3.8 45 4.1 72"
    : "M 4 0 L 4.2 30 Q 3.8 50 4.1 70 L 4 100";

  return (
    <div
      className={`pointer-events-none relative self-stretch w-[10px] shrink-0 ${className}`}
      aria-hidden="true"
    >
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 8 100"
        preserveAspectRatio="none"
        fill="none"
      >
        {halfDraw && (
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="1" />
              <stop offset="55%" stopColor={color} stopOpacity="0.75" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
        )}
        <path
          d={d}
          stroke={halfDraw ? `url(#${gradientId})` : color}
          strokeWidth={1.15}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          filter="url(#pencil-header-filter)"
        />
      </svg>
    </div>
  );
}
