"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Scene } from "./scenes";
import ScenePicture from "./ScenePicture";

// The picture stays put while the text scrolls past it. Each step is an ordinary section with its numbers in words,
// so with no script, or read aloud, it is a plain page.
export default function Story({ scenes, steps }: { scenes: Scene[]; steps: { title: string; text: ReactNode }[] }) {
  const [at, setAt] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The step crossing a line low on the screen, under the picture, is the one being read.
    const seen = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) setAt(Number((entry.target as HTMLElement).dataset.step));
    }, { rootMargin: "-68% 0px -31% 0px" });
    box.current!.querySelectorAll("[data-step]").forEach((step) => seen.observe(step));
    return () => seen.disconnect();
  }, []);
  return (
    <div ref={box} className="p1-story">
      <div className="p1-stage"><ScenePicture scene={scenes[at]} at={at} /></div>
      <ol>
        {steps.map((step, index) => (
          <li key={step.title} data-step={index} aria-current={index === at ? "step" : undefined}>
            <h2 className="b-h2">{step.title}</h2>
            <div>{step.text}</div>
          </li>
        ))}
      </ol>
    </div>
  );
}
