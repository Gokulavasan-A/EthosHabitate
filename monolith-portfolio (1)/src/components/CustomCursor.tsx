"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

export default function CustomCursor() {
  const followerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const isMobile = window.matchMedia("(max-width: 768px)").matches;
    if (isMobile) return;

    const follower = followerRef.current;
    if (!follower) return;

    setIsVisible(true);

    // Initial position off-screen
    gsap.set(follower, { x: -100, y: -100 });

    const onMouseMove = (e: MouseEvent) => {
      // Follower lags slightly for inertia
      gsap.to(follower, {
        x: e.clientX,
        y: e.clientY,
        duration: 0.3,
        ease: "power2.out",
      });
    };

    const onMouseEnterInteractive = (e: Event) => {
      const target = e.currentTarget as HTMLElement;
      const cursorType = target.getAttribute("data-cursor");

      if (cursorType === "view") {
        gsap.to(follower, {
          width: 50,
          height: 50,
          backgroundColor: "rgba(194, 164, 120, 0.15)",
          borderColor: "#C2A478",
          duration: 0.3,
          ease: "power2.out",
        });
      } else if (cursorType === "close") {
        gsap.to(follower, {
          width: 50,
          height: 50,
          backgroundColor: "rgba(0, 0, 0, 0.05)",
          borderColor: "#000000",
          duration: 0.3,
          ease: "power2.out",
        });
      } else {
        // Normal interactive
        gsap.to(follower, {
          width: 36,
          height: 36,
          backgroundColor: "rgba(0, 0, 0, 0.03)",
          borderColor: "rgba(0, 0, 0, 0.4)",
          duration: 0.2,
          ease: "power2.out",
        });
      }
    };

    const onMouseLeaveInteractive = () => {
      gsap.to(follower, {
        width: 24,
        height: 24,
        backgroundColor: "transparent",
        borderColor: "rgba(0, 0, 0, 0.15)",
        duration: 0.2,
        ease: "power2.out",
      });
    };

    window.addEventListener("mousemove", onMouseMove);

    const updateListeners = () => {
      const interactives = document.querySelectorAll("a, button, [role='button'], [data-cursor]");
      interactives.forEach((el) => {
        el.removeEventListener("mouseenter", onMouseEnterInteractive);
        el.removeEventListener("mouseleave", onMouseLeaveInteractive);
        el.addEventListener("mouseenter", onMouseEnterInteractive);
        el.addEventListener("mouseleave", onMouseLeaveInteractive);
      });
    };

    updateListeners();

    const observer = new MutationObserver(updateListeners);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      observer.disconnect();
    };
  }, []);

  if (!isVisible) return null;

  return (
    <div
      ref={followerRef}
      className="pointer-events-none fixed top-0 left-0 z-50 rounded-full border border-black/15 bg-transparent -translate-x-1/2 -translate-y-1/2 transition-[width,height,background-color,border-color] duration-100 ease-out"
      style={{
        width: "24px",
        height: "24px",
      }}
    />
  );
}
