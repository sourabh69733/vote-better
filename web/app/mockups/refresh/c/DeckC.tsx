"use client";

import Link from "next/link";
import { Children, useEffect, useRef, useState, type ReactNode } from "react";

// The deck: full-screen cards in one scroller. It snaps gently, shows where you are, and has a button
// to move on, so it works with a thumb, a mouse wheel, the keyboard or a screen reader's normal reading order.
export default function DeckC({ children, home }: { children: ReactNode; home: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const total = Children.count(children);

  useEffect(() => {
    const root = box.current;
    if (!root) return;
    const cards = [...root.children];
    const watcher = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) setAt(cards.indexOf(entry.target));
    }, { root, threshold: 0.55 });
    cards.forEach((card) => watcher.observe(card));
    return () => watcher.disconnect();
  }, []);

  const last = at >= total - 1;
  const go = () => (box.current?.children[last ? 0 : at + 1] as HTMLElement | undefined)?.scrollIntoView({ block: "start" });
  return (
    <div className="rfc-wrapper">
      <div className="rfc-hud">
        <Link href={home}>✓ Vote Better</Link>
        <span className="rfc-segs" aria-hidden="true">{Array.from({ length: total }, (_, index) => <i key={index} data-on={index <= at} />)}</span>
        <span className="rfc-count" aria-live="polite"><span className="rf-sr">Card </span>{at + 1} of {total}</span>
      </div>
      <div className="rfc-deck" ref={box} tabIndex={0} aria-label="Story cards. Scroll down for the next card.">{children}</div>
      <button type="button" className="rfc-next" onClick={go} aria-label={last ? "Back to the first card" : "Next card"}>{last ? "↑" : "↓"}</button>
    </div>
  );
}
