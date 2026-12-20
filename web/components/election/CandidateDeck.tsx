"use client";

import { useRef, useState } from "react";

import { ChipRow } from "@/components/ui";

export interface DeckCandidate {
  slug: string; rank: number; name: string; party: string; color: string;
  votes: number; share: number; postal: number;
  symbol: string | null; age: number | null; source: string;
  // Two people on the same ballot can share a name.
  sameName: boolean;
}

const num = (value: number) => value.toLocaleString("en-IN");
const VIEWS = [["cards", "Cards"], ["list", "List"]] as const;

function Fact({ label, children, wide = false }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return <div className={wide ? "col-span-2" : ""}><dt className="text-[11px] font-bold text-muted">{label}</dt><dd className="mt-0.5 text-sm font-bold text-ink">{children}</dd></div>;
}

// Everyone who stood in a seat, as equal cards to swipe or as a list. Every card has the same fields in the same
// order, whoever it is. Both views are always in the page: without JavaScript the list shows.
export default function CandidateDeck({ candidates, nota, year }: { candidates: DeckCandidate[]; nota: number | null; year: number }) {
  const [view, setView] = useState<"cards" | "list">("cards");
  const [flipped, setFlipped] = useState<ReadonlySet<string>>(new Set());
  const [at, setAt] = useState(0);
  const deck = useRef<HTMLOListElement>(null);

  const step = () => { const [a, b] = deck.current?.children ?? []; return b ? (b as HTMLElement).offsetLeft - (a as HTMLElement).offsetLeft : 1; };
  function go(to: number) {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    deck.current?.scrollTo({ left: to * step(), behavior: calm ? "auto" : "smooth" });
  }
  function scrolled() {
    const box = deck.current!;
    // The last cards cannot reach the left edge on a wide screen, so the end of the scroll counts as the last one.
    const end = box.scrollLeft > 0 && box.scrollLeft + box.clientWidth >= box.scrollWidth - 2;
    setAt(end ? candidates.length - 1 : Math.min(candidates.length - 1, Math.round(box.scrollLeft / step())));
  }
  function flip(slug: string) {
    const next = new Set(flipped);
    if (!next.delete(slug)) next.add(slug);
    setFlipped(next);
  }
  // At an end an arrow is marked as off but keeps the keyboard focus, which a disabled button would drop.
  const arrow = "grid h-11 w-11 place-items-center rounded-full border-2 border-ink bg-surface text-lg font-bold text-ink aria-disabled:border-line-strong aria-disabled:text-subtle focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-you";

  return (
    <div>
      <div className="mt-4 noscript:hidden"><ChipRow label="Show candidates as" options={VIEWS} value={view} onChange={setView} /></div>

      <div className={view === "cards" ? "noscript:hidden" : "hidden"}>
        <ol ref={deck} tabIndex={0} aria-label="Candidates, most votes first. Scroll sideways." onScroll={scrolled}
          className="relative -mx-4 mt-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-3 pt-1 [scrollbar-width:none] focus-visible:outline-3 focus-visible:outline-you sm:mx-0 sm:scroll-px-1 sm:px-1">
          {candidates.map((candidate) => {
            const back = flipped.has(candidate.slug);
            return (
              <li key={candidate.slug} className="relative flex w-[min(78vw,290px)] shrink-0 snap-start flex-col rounded-[22px] border-2 border-ink bg-surface p-4 shadow-[0_5px_0_var(--color-ink)]">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted">{candidate.rank} of {candidates.length} by votes</p>
                <h3 className="mt-2 text-xl font-extrabold leading-tight tracking-[-0.03em] text-ink">{candidate.name}</h3>
                <p className="mt-1 flex items-start gap-2 text-sm text-body"><i className="mt-1 h-3 w-3 shrink-0 rounded-[3px] border-[1.5px] border-ink" style={{ background: candidate.color }} aria-hidden="true" />{candidate.party}</p>
                {candidate.sameName && <p className="mt-1 text-xs font-semibold text-warn">Another candidate here has the same name. Check the party.</p>}
                <div key={back ? "back" : "front"} className="mb-4 mt-4 min-h-[150px] motion-safe:animate-[popIn_.2s_ease-out]">
                  {back ? (
                    <dl className="grid grid-cols-2 gap-x-3 gap-y-3">
                      <Fact label="Symbol">{candidate.symbol ?? "Not in the record"}</Fact>
                      <Fact label={`Age in ${year}`}>{candidate.age ?? "Not in the record"}</Fact>
                      <Fact label="Votes by post">{num(candidate.postal)}</Fact>
                      <Fact label="In ECI's file">{candidate.source}</Fact>
                      <Fact label="Declared assets and cases" wide>Not collected yet</Fact>
                    </dl>
                  ) : (
                    <dl>
                      <div><dt className="text-[11px] font-bold text-muted">Votes</dt><dd className="font-display text-[2rem] font-extrabold leading-none tracking-[-0.04em] tabular-nums text-ink">{num(candidate.votes)}</dd></div>
                      <div className="mt-4"><dt className="text-[11px] font-bold text-muted">Share of valid votes</dt><dd className="font-display text-xl font-extrabold tabular-nums text-ink">{candidate.share.toFixed(2)}%</dd></div>
                      <div className="mt-2 h-4 overflow-hidden rounded-full border-2 border-ink bg-track" aria-hidden="true"><i className="block h-full" style={{ width: `${Math.max(candidate.share, 0.8)}%`, background: candidate.color }} /></div>
                    </dl>
                  )}
                </div>
                <button type="button" aria-pressed={back} onClick={() => flip(candidate.slug)} className="mt-auto min-h-11 rounded-full border-2 border-ink px-4 text-sm font-extrabold text-ink hover:bg-pop focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-you">
                  Flip<span className="sr-only"> the card of {candidate.name}</span> <span aria-hidden="true">↻</span>
                </button>
              </li>
            );
          })}
        </ol>
        {candidates.length > 1 && (
          <div className="mt-2 flex items-center justify-center gap-4 text-sm font-bold text-body">
            <button type="button" aria-label="Previous candidate" aria-disabled={at === 0} onClick={() => go(Math.max(0, at - 1))} className={arrow}><span aria-hidden="true">←</span></button>
            <span className="min-w-20 text-center tabular-nums" aria-live="polite">{at + 1} of {candidates.length}</span>
            <button type="button" aria-label="Next candidate" aria-disabled={at === candidates.length - 1} onClick={() => go(Math.min(candidates.length - 1, at + 1))} className={arrow}><span aria-hidden="true">→</span></button>
          </div>
        )}
      </div>

      <ol className={`mt-4 divide-y-2 divide-track overflow-hidden rounded-[22px] border-2 border-ink bg-surface noscript:block ${view === "list" ? "" : "hidden"}`}>
        {candidates.map((candidate) => (
          <li key={candidate.slug} className="p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="font-semibold text-ink"><span className="mr-2 text-sm text-muted">{candidate.rank}.</span>{candidate.name}</p>
                <p className="mt-0.5 text-sm text-body">{candidate.party}{candidate.symbol ? ` · symbol: ${candidate.symbol}` : ""}</p>
                {candidate.sameName && <p className="mt-1 text-xs font-semibold text-warn">Another candidate here has the same name. Check the party.</p>}
              </div>
              <div className="shrink-0 text-right tabular-nums"><p className="font-semibold text-ink">{num(candidate.votes)}</p><p className="text-sm text-body">{candidate.share.toFixed(2)}%</p></div>
            </div>
            <div className="mt-3 h-1.5 rounded-full bg-track" aria-hidden="true"><div className="h-full rounded-full" style={{ width: `${Math.max(candidate.share, 0.4)}%`, background: candidate.color }} /></div>
          </li>
        ))}
      </ol>
      {nota !== null && (
        <p className="mt-4 flex items-center justify-between gap-4 rounded-2xl border-2 border-dashed border-line-strong px-4 py-3 text-sm text-body">
          <span>None of the above (NOTA)</span><span className="shrink-0 tabular-nums">{num(nota)} votes</span>
        </p>
      )}
    </div>
  );
}
