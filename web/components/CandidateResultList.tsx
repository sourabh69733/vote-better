"use client";

import Link from "next/link";
import { useId, useState } from "react";

import type { WebPublication } from "@/lib/publication";

type Candidate = WebPublication["dataset"]["candidacies"][number];

export function CandidateResultList({ candidates }: { candidates: Candidate[] }) {
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  const visible = expanded ? candidates : candidates.slice(0, 1);

  return (
    <>
      <ol id={listId} className="d-rows">
        {visible.map((candidate, index) => (
          <li key={candidate.personId} className="d-row n">
            <span className="no pt-3!">{String(index + 1).padStart(2, "0")}</span>
            <div>
              <Link href={`/people/${candidate.personId}`} className="b-link">{candidate.name}</Link>
              <p className="sub -mt-1.5">{candidate.party}</p>
            </div>
            <div className="side">
              <b className="over">{candidate.votes.toLocaleString("en-IN")}</b>
              <Link href={`/facts/${candidate.factIds[2]}`} aria-label={`Source for ${candidate.name} votes`} className="d-chip justify-end">Source</Link>
            </div>
          </li>
        ))}
      </ol>
      {candidates.length > 2 && (
        <button type="button" aria-expanded={expanded} aria-controls={listId} onClick={() => setExpanded((value) => !value)} className="r-btn mt-4">
          <span aria-hidden="true">{expanded ? "▲" : "▼"}</span>
          {expanded ? "Hide other candidates" : `View ${candidates.length - 1} other candidates`}
        </button>
      )}
    </>
  );
}
