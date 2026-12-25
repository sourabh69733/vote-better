"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";
const listen = (changed: () => void) => {
  const media = matchMedia(QUERY);
  media.addEventListener("change", changed);
  return () => media.removeEventListener("change", changed);
};

// True when the visitor asked for less motion. The server doesn't know, so it says no.
export const useCalm = () => useSyncExternalStore(listen, () => matchMedia(QUERY).matches, () => false);
export const isCalm = () => matchMedia(QUERY).matches;
