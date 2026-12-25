"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { isCalm } from "@/components/ballot/useCalm";

// Lets each picture still below the screen start out as the picture before it, and move into place as the reader gets
// to it. The page arrives with every picture finished, so with no script, or with less motion asked for, nothing waits.
export default function StoryMotion({ children, className }: { children: ReactNode; className: string }) {
  const box = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (isCalm()) return;
    const seen = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        delete (target as HTMLElement).dataset.wait;
        seen.unobserve(target);
      }
    }, { rootMargin: "0px 0px -20% 0px" });
    for (const picture of box.current!.querySelectorAll<HTMLElement>("[data-moves]")) {
      if (picture.getBoundingClientRect().top < window.innerHeight) continue;
      picture.dataset.wait = "";
      seen.observe(picture);
    }
    return () => seen.disconnect();
  }, []);
  return <ol ref={box} className={className}>{children}</ol>;
}
