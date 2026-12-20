"use client";

import { useState } from "react";
import type { MockCandidate, MockSource } from "../data";

// The ballot unit: one row per candidate, every row with the same fields. The button does not vote
// and nothing is counted or stored; it opens that candidate's published record.
export default function BallotA({ candidates, nota, source }: { candidates: MockCandidate[]; nota: number; source: MockSource }) {
  const [open, setOpen] = useState<string | null>(candidates[0]?.slug ?? null);
  const [sort, setSort] = useState<"votes" | "name">("votes");
  const rows = sort === "votes" ? candidates : [...candidates].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="rfa-unit">
      <div className="rfa-unit-head">
        <span>Ballot unit · {candidates.length} candidates + NOTA</span>
        <span role="group" aria-label="Order" style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
          Order
          <button type="button" aria-pressed={sort === "votes"} onClick={() => setSort("votes")}>Votes</button>
          <button type="button" aria-pressed={sort === "name"} onClick={() => setSort("name")}>A to Z</button>
        </span>
      </div>
      {rows.map((candidate, index) => {
        const isOpen = open === candidate.slug;
        return (
          <div key={candidate.slug} className="rfa-row">
            <div className="rfa-row-main">
              <span className="n">{String(index + 1).padStart(2, "0")}</span>
              <span>
                <span className="name">{candidate.name}</span><br />
                <span className="party">{candidate.partyName}{candidate.symbol ? ` · symbol: ${candidate.symbol}` : ""}</span>
              </span>
              <span className="rfa-lamp" style={{ ["--lamp" as string]: isOpen ? candidate.color : "transparent" }} aria-hidden="true" />
              <button type="button" className="rfa-press" aria-expanded={isOpen} aria-controls={`rec-${candidate.slug}`} onClick={() => setOpen(isOpen ? null : candidate.slug)}>
                {isOpen ? "Close" : "Open"}<span className="rf-sr"> the record of {candidate.name}</span>
              </button>
            </div>
            {isOpen && (
              <div className="rfa-record" id={`rec-${candidate.slug}`}>
                <div className="rfa-bar" role="img" aria-label={`${candidate.share}% of valid votes`}><i style={{ width: `${candidate.share}%`, ["--fill" as string]: candidate.color }} /></div>
                <dl>
                  <div><dt>Votes</dt><dd>{candidate.votes.toLocaleString("en-IN")}</dd></div>
                  <div><dt>Share of valid votes</dt><dd>{candidate.share}%</dd></div>
                  <div><dt>Of which by post</dt><dd>{candidate.postal.toLocaleString("en-IN")}</dd></div>
                  <div><dt>Age in 2022</dt><dd>{candidate.age ?? "Not in the record"}</dd></div>
                </dl>
                <p className="rfa-src">Source: <a href={source.url}>ECI report 10</a>, {candidate.locator.toLowerCase()}. Declared assets and cases: not collected yet.</p>
              </div>
            )}
          </div>
        );
      })}
      <div className="rfa-nota"><span className="mono">{String(candidates.length + 1).padStart(2, "0")}</span><span><b>None of the above (NOTA)</b></span><span className="mono">{nota.toLocaleString("en-IN")} votes</span></div>
    </div>
  );
}
