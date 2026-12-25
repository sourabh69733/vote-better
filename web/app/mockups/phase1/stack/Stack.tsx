"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Chips from "@/components/ballot/Chips";
import { isCalm } from "@/components/ballot/useCalm";
import { draw } from "./draw";
import { between, cameraFor, place, type Camera, type Pile, type View } from "./piles";

const VIEWS: readonly (readonly [View, string])[] = [["all", "All piles"], ["front", "Straight on"], ["close", "The gap"]];
const MOST_TURN = 0.95;

// The canvas alone, so a story card can show it without the controls.
export function StackCanvas({ piles, view, turn, onTurn, label }: { piles: Pile[]; view: View; turn?: number | null; onTurn?: (yaw: number) => void; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const camera = useRef<Camera | null>(null);
  const grip = useRef<{ x: number; yaw: number } | null>(null);
  useEffect(() => {
    const node = canvas.current!;
    const placed = place(piles);
    const style = getComputedStyle(node);
    const fonts = { head: `${style.getPropertyValue("--ballot-head") || "Archivo"}, sans-serif`, body: style.fontFamily };
    let frame = 0;
    const target = () => {
      const to = cameraFor(view, placed, node.clientWidth, node.clientHeight);
      return turn === null || turn === undefined ? to : { ...to, yaw: turn };
    };
    const size = () => {
      const ratio = Math.min(2, devicePixelRatio || 1);
      node.width = Math.round(node.clientWidth * ratio); node.height = Math.round(node.clientHeight * ratio);
    };
    const paint = (next: Camera) => { camera.current = next; draw(node, next, placed, fonts); };
    const from = camera.current;
    if (!node.width || node.width !== Math.round(node.clientWidth * Math.min(2, devicePixelRatio || 1))) size();
    // Turning by hand follows the finger at once. A new view is a move, so you can see where you went.
    if (!from || grip.current || isCalm() || turn !== null && turn !== undefined) paint(target());
    else {
      const start = performance.now(), to = target();
      const tick = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / 1500));
        paint(between(from, to, t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    let first = true;
    const resized = new ResizeObserver(() => { if (first) { first = false; return; } cancelAnimationFrame(frame); size(); paint(target()); });
    resized.observe(node);
    let live = true;
    void document.fonts.ready.then(() => { if (live && camera.current) draw(node, camera.current, placed, fonts); });
    return () => { live = false; cancelAnimationFrame(frame); resized.disconnect(); };
  }, [piles, view, turn]);
  const move = (event: PointerEvent) => {
    if (!grip.current || !onTurn) return;
    onTurn(Math.max(-MOST_TURN, Math.min(MOST_TURN, grip.current.yaw - (event.clientX - grip.current.x) / 160)));
  };
  return (
    <canvas ref={canvas} className="p1-stack" role="img" aria-label={label} data-turns={onTurn ? "" : undefined}
      onPointerDown={(event) => { if (onTurn && camera.current) { grip.current = { x: event.clientX, yaw: camera.current.yaw }; event.currentTarget.setPointerCapture(event.pointerId); } }}
      onPointerMove={move} onPointerUp={() => { grip.current = null; }} onPointerCancel={() => { grip.current = null; }} />
  );
}

export default function Stack({ piles, label, captions }: { piles: Pile[]; label: string; captions: Record<View, string> }) {
  const [view, setView] = useState<View>("all");
  const [turn, setTurn] = useState<number | null>(null);
  const yaw = turn ?? (view === "front" ? 0 : view === "close" ? -0.32 : -0.5);
  return (
    <section aria-label="The piles">
      <Chips label="Look at" options={VIEWS} value={view} onChange={(next) => { setTurn(null); setView(next); }} tight />
      <p className="p1-said" aria-live="polite">{captions[view]}</p>
      <StackCanvas piles={piles} view={view} turn={turn} onTurn={setTurn} label={label} />
      <label className="p1-turn">Turn the piles
        <input type="range" min={-MOST_TURN} max={MOST_TURN} step={0.05} value={yaw} aria-valuetext={`${Math.round((yaw * 180) / Math.PI)} degrees`} onChange={(event) => setTurn(Number(event.target.value))} />
      </label>
    </section>
  );
}
