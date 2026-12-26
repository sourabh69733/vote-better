"use client";

import { useSyncExternalStore } from "react";

// What a state's tiles and keys show, their order and the marked seat are kept in the address, so a view can be sent
// to someone else, and a seat marked on the tiles is marked on the keys too. The home page keeps its picked seat the same way.
const CHANGED = "vb-keys";
function subscribe(update: () => void) {
  window.addEventListener("popstate", update);
  window.addEventListener(CHANGED, update);
  return () => { window.removeEventListener("popstate", update); window.removeEventListener(CHANGED, update); };
}

// With `step`, the browser's Back button returns to the address as it was before.
export function remember(changes: Record<string, string | null>, step = false) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(changes)) if (value) url.searchParams.set(key, value); else url.searchParams.delete(key);
  window.history[step ? "pushState" : "replaceState"](window.history.state, "", url);
  window.dispatchEvent(new Event(CHANGED));
}

export const useAddress = () => new URLSearchParams(useSyncExternalStore(subscribe, () => window.location.search, () => ""));
