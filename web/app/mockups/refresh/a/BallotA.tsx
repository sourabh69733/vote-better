"use client";

import { useState } from "react";
import type { MockCandidate, MockSource } from "../data";
import { words, type Lang } from "./words";

// Everyone who stood, as numbered ballot rows with the same fields in the same order. The whole row opens that
// candidate's record. Nothing beside a name looks like a voting button, and nothing is counted or stored.
export default function BallotA({ candidates, nota, source, lang }: { candidates: MockCandidate[]; nota: number; source: MockSource; lang: Lang }) {
  const t = words[lang];
  const [sort, setSort] = useState<"votes" | "name">("votes");
  const rows = sort === "votes" ? candidates : [...candidates].sort((a, b) => a.name.localeCompare(b.name));
  const num = (value: number) => value.toLocaleString("en-IN");
  return (
    <>
      <p className="rfa-note">{t.stoodNote(sort === "votes")}</p>
      <div className="rfa-chips" role="group" aria-label={t.order}>
        <button type="button" className="rfa-chip" aria-pressed={sort === "votes"} onClick={() => setSort("votes")}>{t.byVotes}</button>
        <button type="button" className="rfa-chip" aria-pressed={sort === "name"} onClick={() => setSort("name")}>{t.byName}</button>
      </div>
      <ol className="rfa-unit">
        {rows.map((candidate, index) => (
          <li key={candidate.slug}>
            <details className="rfa-row">
              <summary>
                <span className="n">{index + 1}</span>
                <span className="who">
                  <span className="name">{candidate.name}</span>
                  <span className="party"><i style={{ background: candidate.color }} aria-hidden="true" />{candidate.party === "IND" ? t.independent : candidate.partyName}</span>
                </span>
                <span className="votes"><b>{num(candidate.votes)}</b> {t.votesWord}</span>
                <span className="arrow" aria-hidden="true" />
              </summary>
              <div className="rfa-record">
                <div className="rfa-bar" aria-hidden="true"><i style={{ width: `${candidate.share}%` }} /></div>
                <dl>
                  <div><dt>{t.shareLabelShort}</dt><dd>{candidate.share.toFixed(2)}%</dd></div>
                  <div><dt>{t.symbol}</dt><dd>{candidate.symbol ?? t.notInRecord}</dd></div>
                  <div><dt>{t.age}</dt><dd>{candidate.age ?? t.notInRecord}</dd></div>
                  <div><dt>{t.post}</dt><dd>{num(candidate.postal)}</dd></div>
                  <div className="wide"><dt>{t.assets}</dt><dd>{t.notCollected}</dd></div>
                </dl>
                <p className="rfa-src">{t.source}: <a href={source.url}>ECI report 10</a>, {t.row(candidate.locator)}.</p>
              </div>
            </details>
          </li>
        ))}
        <li className="rfa-nota"><span className="n">{rows.length + 1}</span><b>{t.nota}</b><span className="votes"><b>{num(nota)}</b> {t.votesWord}</span></li>
      </ol>
    </>
  );
}
