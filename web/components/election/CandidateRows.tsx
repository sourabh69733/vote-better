"use client";

import { useState } from "react";

import { OpenRow, Party } from "@/components/ballot/Ballot";
import Chips from "@/components/ballot/Chips";

export interface CandidateRow {
  slug: string; name: string; party: string; color: string; votes: number; share: number; postal: number;
  symbol: string | null; age: number | null; source: string; sameName: boolean;
}

const ORDERS = [["votes", "Most votes"], ["name", "A to Z"]] as const;
const num = (value: number) => value.toLocaleString("en-IN");

// Everyone who stood, one numbered row each, with the same fields in the same order. The whole row opens the
// details. Nothing beside a name looks like a voting button. Without JavaScript the rows still open.
export default function CandidateRows({ candidates, nota, year }: { candidates: CandidateRow[]; nota: number | null; year: number }) {
  const [order, setOrder] = useState<"votes" | "name">("votes");
  const rows = order === "votes" ? candidates : [...candidates].sort((a, b) => a.name.localeCompare(b.name, "en-IN"));
  return (
    <>
      <p className="b-note">{order === "votes" ? "Most votes first." : "In A to Z order."} These are not ballot numbers. Tap a name for the details.</p>
      {candidates.length > 1 && <Chips label="Order" options={ORDERS} value={order} onChange={setOrder} />}
      <ol className="b-rows">
        {rows.map((candidate, index) => (
          <li key={candidate.slug}>
            <OpenRow n={index + 1}
              main={<>
                <span className="name">{candidate.name}</span>
                <span className="sub"><Party color={candidate.color}>{candidate.party}</Party></span>
                {candidate.sameName && <span className="warn">Another candidate here has the same name. Check the party.</span>}
              </>}
              side={<><b>{num(candidate.votes)}</b> {candidate.votes === 1 ? "vote" : "votes"}</>}>
              <div className="b-bar" aria-hidden="true"><i style={{ width: `${Math.max(candidate.share, 0.4)}%` }} /></div>
              <dl>
                <div><dt>Share of valid votes</dt><dd>{candidate.share.toFixed(2)}%</dd></div>
                <div><dt>Symbol</dt><dd>{candidate.symbol ?? "Not in the record"}</dd></div>
                <div><dt>Age in {year}</dt><dd>{candidate.age ?? "Not in the record"}</dd></div>
                <div><dt>Votes by post</dt><dd>{num(candidate.postal)}</dd></div>
                <div><dt>In ECI&apos;s file</dt><dd>{candidate.source}</dd></div>
                <div className="wide"><dt>Declared assets and cases</dt><dd>Not collected yet</dd></div>
              </dl>
            </OpenRow>
          </li>
        ))}
        {nota !== null && <li className="plain"><span className="n">{rows.length + 1}</span><b>None of the above (NOTA)</b><span className="side"><b>{num(nota)}</b> votes</span></li>}
      </ol>
    </>
  );
}
