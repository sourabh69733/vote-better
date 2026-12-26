"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import { createPortal } from "react-dom";
import type { Story } from "@/lib/scenes";

type Player = ComponentType<{ story: Story; font: string; onClose: () => void }>;

// The player and its styles are fetched when someone reaches for the button, not with every page. A Ballot page already
// has the title face, so its own is used there.
async function load(button: Element | null) {
  const own = button && getComputedStyle(button).getPropertyValue("--ballot-head").trim();
  const [file, font] = await Promise.all([import("./StoryPlayer"), own || import("./face").then(({ face }) => face.style.fontFamily)]);
  return { View: file.default as Player, font };
}

// A "Play story" button. A link ending in ?story=1 opens the story straight away.
// "light" sits on the dark profile header; "brand" sits on a white page.
export default function StoryLauncher({ story, className = "", variant = "light" }: { story: Story; className?: string; variant?: "light" | "brand" }) {
  const button = useRef<HTMLButtonElement>(null);
  const [player, setPlayer] = useState<Awaited<ReturnType<typeof load>> | null>(null);
  const [failed, setFailed] = useState(false);

  // A phone that lost its signal gets a line saying so, and the next tap tries again.
  const open = () => load(button.current).then((ready) => { setFailed(false); setPlayer(ready); }, () => setFailed(true));

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("story") !== "1") return;
    // Remove the flag only once the story opens, so a cancelled first run can retry.
    const show = setTimeout(() => {
      url.searchParams.delete("story");
      window.history.replaceState(null, "", url);
      open();
    }, 0);
    return () => clearTimeout(show);
  }, []);

  if (story.scenes.length < 2) return null;
  const warm = () => { load(button.current).catch(() => {}); };
  return (
    <>
      <button ref={button} type="button" onClick={open} onPointerEnter={warm} onFocus={warm}
        className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-bold ${variant === "light" ? "bg-white text-ink hover:bg-white/90" : "bg-brand text-white hover:bg-brand-strong"} ${className}`}>
        <span aria-hidden="true">▶</span> {failed ? "Could not load. Try again" : `Play story · ${story.scenes.length} scenes`}
      </button>
      {/* Drawn at the end of the page, not beside the button: a parent with a clip, filter or transform would
          otherwise hold the player under the site header, with Close and Pause out of reach. */}
      {player && createPortal(<player.View story={story} font={player.font} onClose={() => setPlayer(null)} />, document.body)}
    </>
  );
}
