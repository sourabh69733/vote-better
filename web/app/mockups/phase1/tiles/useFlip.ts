"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import { isCalm } from "@/components/ballot/useCalm";

// Moves each [data-tile] from where it was to where it is now. The page's own order changes first, so the keyboard
// and a screen reader always follow what is on screen; the movement is only drawn on top.
// Call the function it returns right before changing the order.
export function useFlip(box: RefObject<HTMLElement | null>, order: string) {
  const before = useRef<Map<string, DOMRect> | null>(null);
  const tiles = () => [...(box.current?.querySelectorAll<HTMLElement>("[data-tile]") ?? [])];
  useLayoutEffect(() => {
    const from = before.current;
    before.current = null;
    if (!from || isCalm()) return;
    // Read every place first, then start every move, so the browser lays the page out once.
    const moves = tiles().map((tile) => ({ tile, was: from.get(tile.dataset.tile!), now: tile.getBoundingClientRect() }));
    for (const { tile, was, now } of moves) {
      if (!was || (was.x === now.x && was.y === now.y)) continue;
      tile.animate([{ transform: `translate(${was.x - now.x}px, ${was.y - now.y}px)` }, { transform: "none" }], { duration: 800, easing: "cubic-bezier(.4, 0, .2, 1)" });
    }
  }, [order]); // eslint-disable-line react-hooks/exhaustive-deps -- only a new order moves tiles
  return () => { before.current = new Map(tiles().map((tile) => [tile.dataset.tile!, tile.getBoundingClientRect()])); };
}
