"use client";

import Image from "next/image";
import Link from "next/link";

export default function AdminLogo({
  className = "",
  size = "md",
  align = "left",
}: {
  className?: string;
  size?: "sm" | "md" | "lg";
  align?: "left" | "center";
}) {
  const dims =
    size === "lg"
      ? "h-24 w-[280px] md:h-28 md:w-[320px]"
      : size === "sm"
        ? "h-10 w-[140px]"
        : "h-12 w-[168px] md:h-14 md:w-[196px]";

  return (
    <Link
      href="/"
      aria-label="ĒTHOS HABITATS — back to site"
      className={`relative block shrink-0 overflow-visible transition-opacity hover:opacity-80 ${dims} ${
        align === "center" ? "mx-auto" : ""
      } ${className}`}
    >
      <Image
        src="/ethos-logo-clear.png"
        alt="ĒTHOS HABITATS"
        fill
        priority
        className={`object-contain pointer-events-none ${
          align === "center" ? "object-center" : "object-left"
        }`}
        sizes={size === "lg" ? "320px" : "248px"}
      />
    </Link>
  );
}
