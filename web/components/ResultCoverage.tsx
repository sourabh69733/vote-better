import { getAreaCoverage } from "@/lib/publication";

function shortDate(instant: string): string {
  return new Date(instant).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata",
  });
}

const labels = {
  covered: "Covered",
  partial: "Partial",
  missing: "Missing",
  stale: "Check failed",
  disputed: "Needs review",
  "not-covered": "Not covered",
};

export function ResultCoverage({ areaId }: { areaId: string }) {
  const coverage = getAreaCoverage(areaId);
  if (!coverage) {
    return (
      <section className="r-sec" aria-label="Election result coverage">
        <h2 className="r-h2">Election result coverage</h2>
        <div className="r-body"><p className="d-gap">Automated coverage is not yet assessed for this area. See each displayed record for its own source.</p></div>
      </section>
    );
  }

  return (
    <section className="r-sec" aria-label="Election result coverage">
      <div>
        <h2 className="r-h2">Election result coverage</h2>
        <p className="mt-2"><span className="r-tag">{labels[coverage.state]}</span></p>
      </div>
      <div className="r-body">
        {coverage.observedCandidateRows === null ? (
          <p>No candidate result rows have been captured.</p>
        ) : (
          <p>
            <strong className="d-num block">{coverage.publishedCandidateRows} of {coverage.observedCandidateRows}</strong>
            candidate result rows published from this official return
          </p>
        )}
        <p className="d-meta">{coverage.reason}</p>
        {coverage.lastAttemptedAt && <p className="d-small mt-3">Last source check {shortDate(coverage.lastAttemptedAt)}{coverage.lastAttemptOutcome === "succeeded" ? " · succeeded" : " · failed"}</p>}
        <details className="d-more mt-2">
          <summary>Dates and source</summary>
          <dl className="r-facts mt-2">
            {coverage.lastAttemptedAt && <div><dt>Source checked</dt><dd>{coverage.lastAttemptedAt}</dd></div>}
            {coverage.lastCapturedAt && <div><dt>Snapshot captured</dt><dd>{coverage.lastCapturedAt}</dd></div>}
            {coverage.lastReviewedAt && <div><dt>Last review</dt><dd>{coverage.lastReviewedAt}</dd></div>}
            {coverage.lastPublishedAt && <div><dt>Last publication</dt><dd>{coverage.lastPublishedAt}</dd></div>}
          </dl>
          <a href={coverage.sourceUrl} target="_blank" rel="noopener noreferrer" className="b-link">Open official return ↗</a>
        </details>
      </div>
    </section>
  );
}
