const STROKE = "rgba(23,23,23,0.32)";
const STROKE_W = 1.15;

function Corner({ className }: { className: string }) {
  return (
    <svg
      className={`absolute h-4 w-4 overflow-visible ${className}`}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2 12 L2 2.5 Q2 2 2.5 2 L12 2"
        stroke={STROKE}
        strokeWidth={1.15}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        filter="url(#pencil-header-filter)"
      />
    </svg>
  );
}

/** Quiet drafting frame: one wobbly outline and four corner ticks. */
export default function SketchHeaderBorders() {
  return (
    <div className="pointer-events-none absolute inset-0 z-20" aria-hidden="true">
      <div className="absolute top-0 left-[-8px] right-[-8px] h-[8px]">
        <svg className="h-full w-full overflow-visible" viewBox="0 0 100 8" preserveAspectRatio="none" fill="none">
          <path
            d="M 0 4.2 Q 18 3.2 40 4.4 T 80 3.8 T 100 4.1"
            stroke={STROKE}
            strokeWidth={STROKE_W}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            filter="url(#pencil-header-filter)"
          />
        </svg>
      </div>
      <div className="absolute bottom-0 left-[-8px] right-[-8px] h-[8px]">
        <svg className="h-full w-full overflow-visible" viewBox="0 0 100 8" preserveAspectRatio="none" fill="none">
          <path
            d="M 0 3.8 Q 22 4.8 48 3.6 T 100 4"
            stroke={STROKE}
            strokeWidth={STROKE_W}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            filter="url(#pencil-header-filter)"
          />
        </svg>
      </div>
      <div className="absolute top-[-8px] bottom-[-8px] left-0 w-[8px]">
        <svg className="h-full w-full overflow-visible" viewBox="0 0 8 100" preserveAspectRatio="none" fill="none">
          <path
            d="M 3.6 0 Q 2.8 30 3.8 55 T 3.5 100"
            stroke={STROKE}
            strokeWidth={STROKE_W}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            filter="url(#pencil-header-filter)"
          />
        </svg>
      </div>
      <div className="absolute top-[-8px] bottom-[-8px] right-0 w-[8px]">
        <svg className="h-full w-full overflow-visible" viewBox="0 0 8 100" preserveAspectRatio="none" fill="none">
          <path
            d="M 4.4 0 Q 5.2 28 4.2 58 T 4.5 100"
            stroke={STROKE}
            strokeWidth={STROKE_W}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            filter="url(#pencil-header-filter)"
          />
        </svg>
      </div>

      <Corner className="-top-1.5 -left-1.5" />
      <Corner className="-top-1.5 -right-1.5 rotate-90" />
      <Corner className="-bottom-1.5 -right-1.5 rotate-180" />
      <Corner className="-bottom-1.5 -left-1.5 -rotate-90" />
    </div>
  );
}
