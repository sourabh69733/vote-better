"use client";

import { useRef, useState } from "react";
import type { MockCandidate } from "../data";
import { num } from "../util";

// Everyone who stood, as a deck of equal cards to swipe. Every card has the same fields in the same
// order, front and back. The list view shows the same figures as a table.
export default function DeckB({ candidates, nota }: { candidates: MockCandidate[]; nota: number }) {
  const [view, setView] = useState<"cards" | "list">("cards");
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const [at, setAt] = useState(0);
  const deck = useRef<HTMLDivElement>(null);
  const go = (index: number) => {
    const next = Math.max(0, Math.min(candidates.length - 1, index));
    setAt(next);
    const card = deck.current?.children[next] as HTMLElement | undefined;
    card?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", inline: "start", block: "nearest" });
  };
  return (
    <>
      <div className="rfb-lens" role="group" aria-label="Show candidates as">
        <button type="button" aria-pressed={view === "cards"} onClick={() => setView("cards")}>Cards</button>
        <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}>List</button>
      </div>
      {view === "cards" ? (
        <>
          <div className="rfb-deck" ref={deck} tabIndex={0} aria-label="Candidates, in order of votes. Scroll sideways."
            onScroll={(event) => { const box = event.currentTarget; const width = (box.children[0] as HTMLElement).offsetWidth + 12; setAt(Math.round(box.scrollLeft / width)); }}>
            {candidates.map((candidate) => {
              const back = flipped[candidate.slug];
              return (
                <article key={candidate.slug} className="rfb-card rfb-cand" aria-label={candidate.name}>
                  <div className="rfb-face" key={back ? "back" : "front"}>
                    <p className="rfb-label"><span>{candidate.rank} of {candidates.length}, by votes</span><span>{back ? "Back" : "Front"}</span></p>
                    <h3>{candidate.name}</h3>
                    <p className="rfb-chip"><i style={{ ["--c" as string]: candidate.color }} />{candidate.partyName}</p>
                    {back ? (
                      <dl>
                        <div><dt>Symbol</dt><dd className="small">{candidate.symbol ?? "Not in the record"}</dd></div>
                        <div><dt>Age in 2022</dt><dd className="small">{candidate.age ?? "Not in the record"}</dd></div>
                        <div><dt>Votes by post</dt><dd className="small">{num(candidate.postal)}</dd></div>
                        <div><dt>Source</dt><dd className="small">ECI report 10, {candidate.locator.toLowerCase()}</dd></div>
                        <div style={{ gridColumn: "1 / -1" }}><dt>Declared assets and cases</dt><dd className="small">Not collected yet</dd></div>
                      </dl>
                    ) : (
                      <>
                        <div className="rfb-share" role="img" aria-label={`${candidate.share}% of valid votes`}><i style={{ width: `${candidate.share}%`, ["--c" as string]: candidate.color }} /></div>
                        <dl>
                          <div><dt>Votes</dt><dd>{num(candidate.votes)}</dd></div>
                          <div><dt>Share</dt><dd>{candidate.share}%</dd></div>
                        </dl>
                      </>
                    )}
                    <button type="button" className="rfb-btn light" aria-pressed={!!back} onClick={() => setFlipped({ ...flipped, [candidate.slug]: !back })}>
                      Flip <span aria-hidden="true">↻</span><span className="rf-sr"> the card of {candidate.name}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          <div className="rfb-deck-nav">
            <button type="button" aria-label="Previous candidate" disabled={at === 0} onClick={() => go(at - 1)}>←</button>
            <span aria-live="polite">{at + 1} of {candidates.length}</span>
            <button type="button" aria-label="Next candidate" disabled={at >= candidates.length - 1} onClick={() => go(at + 1)}>→</button>
          </div>
        </>
      ) : (
        <table className="rfb-table">
          <thead><tr><th>Candidate</th><th>Party</th><th className="r">Votes</th><th className="r">Share</th></tr></thead>
          <tbody>
            {candidates.map((candidate) => (
              <tr key={candidate.slug}>
                <td><b>{candidate.name}</b></td>
                <td><span className="rfb-chip"><i style={{ ["--c" as string]: candidate.color }} />{candidate.party}</span></td>
                <td className="r">{num(candidate.votes)}</td>
                <td className="r">{candidate.share}%</td>
              </tr>
            ))}
            <tr><td>None of the above (NOTA)</td><td /><td className="r">{num(nota)}</td><td /></tr>
          </tbody>
        </table>
      )}
    </>
  );
}
