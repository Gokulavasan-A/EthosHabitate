"use client";

import type { ReactNode } from "react";
import {
  CATEGORY_ICONS,
  DEFAULT_CATEGORY_ICON_ID,
  resolveCategoryIconId,
  type CategoryIconId,
} from "../data/categoryIcons";

export function CategoryIconGlyph({ iconId }: { iconId: CategoryIconId }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 26 26"
      fill="none"
      stroke="var(--foreground)"
      strokeWidth="1.2"
      strokeLinecap="square"
      strokeLinejoin="miter"
    >
      {CATEGORY_ICONS[iconId]}
    </svg>
  );
}

export default function CategoryIcon({
  iconId,
  category,
  className = "",
}: {
  iconId?: string;
  category?: string;
  className?: string;
}) {
  const resolved = resolveCategoryIconId(iconId);

  return (
    <span
      className={`inline-grid place-items-center ${className}`}
      style={{
        width: 44,
        height: 32,
        border: "2px solid var(--line)",
        background: "transparent",
      }}
      aria-hidden
      title={category}
    >
      <CategoryIconGlyph iconId={resolved ?? DEFAULT_CATEGORY_ICON_ID} />
    </span>
  );
}

export function renderCategoryIcon(iconId: string): ReactNode {
  return <CategoryIconGlyph iconId={resolveCategoryIconId(iconId)} />;
}
