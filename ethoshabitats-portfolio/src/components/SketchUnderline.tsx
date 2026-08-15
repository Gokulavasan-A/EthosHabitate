"use client";

interface SketchUnderlineProps {
  className?: string;
  color?: string;
}

/** A loose hand-drawn wavy underline — used in place of a rigid solid bar
 * to mark the active nav item, matching the sketch-line header treatment. */
export default function SketchUnderline({
  className = "",
  color = "#171717",
}: SketchUnderlineProps) {
  return (
    <svg
      viewBox="0 0 100 6"
      preserveAspectRatio="none"
      className={`absolute -bottom-1 left-0 w-full h-[6px] pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <path
        d="M1 3.2 Q15 1.3 30 3.4 T60 2.7 T99 3.6"
        stroke={color}
        strokeWidth={1.6}
        fill="none"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
