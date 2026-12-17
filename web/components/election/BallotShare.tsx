"use client";

import { useSyncExternalStore } from "react";

import StoryLauncher from "@/components/story/StoryLauncher";
import { ButtonLink } from "@/components/ui";
import { formatDay, pauseState, todayIso, type SharingPause } from "@/lib/elections";
import type { Deck } from "@/lib/share/decks";

function everyMinute(check: () => void) {
  const timer = setInterval(check, 60_000);
  return () => clearInterval(timer);
}

// The deck buttons on a seat's candidate page: there while voters are choosing, replaced by one line
// in the quiet period before voting ends, and gone once the seat has voted.
// The page is kept for an hour, and the first visitor after a quiet spell can still be handed an older
// copy, so the day is checked again in the browser. `today` is the day the page was drawn.
export default function BallotShare({ deck, pause, today }: { deck: Deck | null; pause?: SharingPause; today: string }) {
  const state = pauseState(pause, useSyncExternalStore(everyMinute, () => todayIso(), () => today));
  if (state === "after") return null;
  if (state === "paused") {
    return <p role="note" className="mt-4 text-sm text-muted">Sharing is paused until the end of {formatDay(pause!.until)}, because election law sets a quiet period for the 48 hours before voting ends.</p>;
  }
  if (!deck) return null;
  return (
    <div className="mt-5 flex flex-wrap gap-3">
      <StoryLauncher story={deck} variant="brand" />
      <ButtonLink href={`/share/${deck.key}`}>Share on Instagram</ButtonLink>
    </div>
  );
}
