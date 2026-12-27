import { Part } from "@/components/data/Data";
import ReportLink from "@/components/ReportLink";
import type { ElectionResults, ResultFile } from "@/lib/results";

const day = (value: string) => new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const CHECKS: Record<"2024" | "older" | "assembly", string[]> = {
  assembly: [
    "Every candidate's general and postal votes add up to their total.",
    "Every winner, runner-up and margin matches ECI's list of successful candidates.",
    "Electors, NOTA and valid votes match ECI's seat-wise voters report.",
    "Every party's seat count matches ECI's party performance report.",
  ],
  "2024": [
    "Every candidate's general and postal votes add up to their total.",
    "Candidate votes in each seat add up to ECI's valid vote count.",
    "Every winner and runner-up matches ECI's separate list of successful candidates.",
    "Party names come from ECI's list of political parties.",
  ],
  older: [
    "Every candidate's general and postal votes add up to their total.",
    "Vote shares in each seat agree with each other, and each seat has one NOTA row.",
    "Every winner and margin matches ECI's separate list of successful candidates.",
    "Vote share and valid votes are calculated from ECI's figures.",
  ],
};

// The source, the exact rows, when we captured it and how it was checked.
export default function SourceNote({ data, rows, reviewedAt, file }: { data: ElectionResults; rows?: string; reviewedAt?: string; file?: ResultFile }) {
  const source = file ?? data.source;
  const checks = CHECKS[data.election.id === "lok-sabha-2024" ? "2024" : data.election.id.includes("assembly") ? "assembly" : "older"];
  return (
    <Part headingId="source-heading" title="Where this comes from">
      <p className="d-lines">
        <a href={source.url} target="_blank" rel="noopener noreferrer">
          {data.source.authority}, {source.title} ↗
        </a>
        {rows ? <> · {rows}</> : null}
      </p>
      <dl className="d-figs three mt-5">
        <div><dt>Captured</dt><dd>{day(source.capturedAt)}</dd></div>
        <div><dt>Checked</dt><dd>{reviewedAt ? day(reviewedAt) : day(data.publishedAt)}, automated consistency checks</dd></div>
        <div><dt>File fingerprint</dt><dd className="break-all">{source.contentHash.slice(0, 19)}…</dd></div>
      </dl>
      {file ? null : (
        <details className="d-more mt-3">
          <summary>What was checked</summary>
          <ul className="r-list mb-3 mt-1 text-[.98rem]">{checks.map((check) => <li key={check}>{check}</li>)}</ul>
        </details>
      )}
      <p className="d-small mt-3">{data.source.disclaimer} {data.source.note}</p>
      <ReportLink className="r-back">Report a mistake on this page</ReportLink>
    </Part>
  );
}
