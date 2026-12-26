"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import type { Story } from "@/lib/scenes";
import Scene from "./Scene";
import "./story.css";


const SCENE_MS = 4500;

// `font` is the font family of the Ballot titles.
// Plays a story: full screen on phones, a centred card on larger screens.
// Tap right or left, hold to pause, swipe down or press Escape to close.
export default function StoryPlayer({ story, font, onClose }: { story: Story; font: string; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const dialog = useRef<HTMLDivElement>(null);
  const press = useRef<{ x: number; y: number; time: number; held: boolean } | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const last = story.scenes.length - 1;
  const progressRef = useRef(0);

  const go = useCallback((next: number) => {
    progressRef.current = 0;
    setIndex(Math.max(0, Math.min(last, next)));
    setProgress(0);
  }, [last]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);

  // Progress lives in a ref so pausing resumes where it stopped without restarting the timer each tick.
  useEffect(() => {
    if (paused) return;
    const start = performance.now() - progressRef.current * SCENE_MS;
    const timer = setInterval(() => {
      const value = Math.min(1, (performance.now() - start) / SCENE_MS);
      progressRef.current = value;
      setProgress(value);
      if (value >= 1) {
        clearInterval(timer);
        if (index < last) go(index + 1);
      }
    }, 80);
    return () => clearInterval(timer);
  }, [index, paused, last, go]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") go(index + 1);
      if (event.key === "ArrowLeft") go(index - 1);
      if (event.key === " ") { event.preventDefault(); setPaused((value) => !value); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, go, onClose]);

  function onPointerDown(event: ReactPointerEvent) {
    if ((event.target as HTMLElement).closest("a,button")) return;
    press.current = { x: event.clientX, y: event.clientY, time: performance.now(), held: false };
    holdTimer.current = setTimeout(() => {
      if (press.current) press.current.held = true;
      setPaused(true);
    }, 250);
  }

  function onPointerUp(event: ReactPointerEvent) {
    clearTimeout(holdTimer.current);
    const start = press.current;
    press.current = null;
    if (!start) return;
    if (start.held) { setPaused(false); return; }
    if (event.clientY - start.y > 80) { onClose(); return; }
    const box = event.currentTarget.getBoundingClientRect();
    go(event.clientX - box.left < box.width / 3 ? index - 1 : index + 1);
  }

  const scene = story.scenes[index];

  return (
    <div className="story-back" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous scene">‹</button>

      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-label={`Story about ${story.name}`}
        tabIndex={-1}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { clearTimeout(holdTimer.current); press.current = null; setPaused(false); }}
        className="story"
        style={{ "--ballot-head": font } as CSSProperties}
      >
        <div className="bars">
          {story.scenes.map((item, position) => (
            <span key={`${item.kind}-${position}`}><i style={{ width: `${position < index ? 100 : position === index ? progress * 100 : 0}%` }} /></span>
          ))}
        </div>
        <div className="top">
          <span>{story.name}</span>
          <div className="flex shrink-0">
            <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? "Play" : "Pause"}>{paused ? "▶" : "❚❚"}</button>
            <button type="button" onClick={onClose} aria-label="Close story">×</button>
          </div>
        </div>
        <div className="view" aria-live="polite">
          <Scene key={index} scene={scene} onClose={onClose} />
        </div>
        <div className="foot">
          {scene.source && <p>Source: {scene.source}</p>}
          <p>{index + 1} of {story.scenes.length} · tap to continue</p>
        </div>
      </div>

      <button type="button" onClick={() => go(index + 1)} disabled={index === last} aria-label="Next scene">›</button>
    </div>
  );
}
