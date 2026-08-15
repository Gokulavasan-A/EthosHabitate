"use client";

interface SketchFrameProps {
  className?: string;
  color?: string;
  strokeWidth?: number;
  showBorder?: boolean;
  corners?: boolean;
  cornerSize?: number;
  cornerInset?: number;
}

/**
 * Decorative hand-drawn-looking frame: a slightly wobbled rectangle border
 * plus optional corner "registration mark" ticks that poke out past the
 * box, echoing architectural sketch/drafting annotations. Purely
 * decorative — absolutely positioned, non-interactive, and hidden from
 * assistive tech.
 */
export default function SketchFrame({
  className = "",
  color = "rgba(23,23,23,0.35)",
  strokeWidth = 1.1,
  showBorder = true,
  corners = true,
  cornerSize = 12,
  cornerInset = 4,
}: SketchFrameProps) {
  const cornerPositions = [
    { top: -cornerInset, left: -cornerInset, rotate: 0 },
    { top: -cornerInset, right: -cornerInset, rotate: 90 },
    { bottom: -cornerInset, right: -cornerInset, rotate: 180 },
    { bottom: -cornerInset, left: -cornerInset, rotate: 270 },
  ];

  return (
    <div
      className={`pointer-events-none absolute inset-0 ${className}`}
      aria-hidden="true"
    >
      {showBorder && (
        <svg
          className="absolute inset-0 w-full h-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d="M 0.6 1.4 L 34 0.7 L 68 1.6 L 99.3 0.9
               M 99.1 1.1 L 99.6 42 L 98.9 78 L 99.4 98.6
               M 99.5 98.9 L 63 99.5 L 31 98.7 L 0.5 99.3
               M 0.7 99.1 L 1.2 61 L 0.5 33 L 0.9 1.2"
            stroke={color}
            strokeWidth={strokeWidth}
            vectorEffect="non-scaling-stroke"
            strokeLinecap="round"
          />
        </svg>
      )}

      {corners &&
        cornerPositions.map((pos, i) => (
          <svg
            key={i}
            width={cornerSize}
            height={cornerSize}
            viewBox="0 0 20 20"
            className="absolute"
            style={{
              top: pos.top,
              left: pos.left,
              right: pos.right,
              bottom: pos.bottom,
              transform: `rotate(${pos.rotate}deg)`,
            }}
          >
            <path
              d="M2 14 L2 3 Q2 2 3 2 L14 2"
              stroke={color}
              strokeWidth={strokeWidth * 1.15}
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        ))}
    </div>
  );
}
