import DeclaredNote from "@/components/election/DeclaredNote";
import { SectionHeading, StatGrid } from "@/components/ui";
import { formatTime, type DeclaredElection, type DeclaredResult, type DeclaredSeat } from "@/lib/declared";
import { partyColor } from "@/lib/party-colors";
import { formatNumber } from "@/lib/results";

// One seat's declared result: the winner, then every candidate's votes.
export default function DeclaredSeatResult({ seat, result, source }: { seat: DeclaredSeat; result: DeclaredResult; source: DeclaredElection["source"] }) {
  const [winner, second] = result.candidates;
  const total = result.totals?.total ?? 0;
  const share = (votes: number) => (total ? (votes / total) * 100 : 0);
  return (
    <>
      {seat.undeclaredSince && (
        <p role="note" className="mt-6 rounded-2xl border border-you/30 bg-you-soft/40 p-4 text-sm leading-6 text-body">
          <strong className="text-ink">This result may change.</strong> ECI&apos;s results site stopped marking this seat as declared. This site first saw that on {formatTime(seat.undeclaredSince)}. Below is the last result ECI declared.{" "}
          <a href={seat.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-link underline">See ECI&apos;s page ↗</a>
        </p>
      )}
      <section className="mt-8 overflow-hidden rounded-[24px] border border-line bg-surface" aria-labelledby="winner-heading">
        <div className="flex gap-4 p-6 sm:p-8">
          <span className="w-2 shrink-0 rounded-full" style={{ background: partyColor(winner.party) }} aria-hidden="true" />
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-eyebrow">{result.uncontested ? "Elected unopposed" : "Won the seat"}</p>
            <h2 id="winner-heading" className="mt-2 text-3xl font-semibold tracking-[-0.025em] text-ink">{winner.name}</h2>
            <p className="mt-1 text-body">{winner.party}</p>
            <p className="mt-4 text-[15px] leading-7 text-body">
              {result.margin === null ? "No vote was held, because one candidate was left." : <>Won by <strong className="text-ink">{formatNumber(result.margin)} {result.margin === 1 ? "vote" : "votes"}</strong> over {second.name} ({second.party}).</>}
            </p>
          </div>
        </div>
        {winner.votes && (
          <div className="border-t border-line-soft">
            <StatGrid stats={[
              ["Votes", formatNumber(winner.votes.total)],
              ["Share of votes", `${share(winner.votes.total).toFixed(2)}%`],
              ["Candidates", String(result.candidates.length)],
              ["Votes counted", formatNumber(total)],
            ]} />
          </div>
        )}
      </section>
      {!result.uncontested && (
        <section className="mt-8" aria-labelledby="votes-heading">
          <SectionHeading id="votes-heading" title="Everyone who contested" lead="Ranked by votes. Share is of all votes counted, with NOTA, as on ECI's results site." />
          <ol className="mt-4 grid gap-2">
            {result.candidates.map((candidate, index) => (
              <li key={`${candidate.sourceName}/${candidate.party}/${index}`} className="rounded-2xl border border-line-soft bg-surface p-4 sm:p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink"><span className="mr-2 text-sm text-subtle">{index + 1}.</span>{candidate.name}</p>
                    <p className="mt-0.5 text-sm text-body">{candidate.party}</p>
                    <p className="mt-1 text-xs tabular-nums text-muted">{formatNumber(candidate.votes!.evm)} on voting machines, {formatNumber(candidate.votes!.postal)} by post</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-semibold tabular-nums text-ink">{formatNumber(candidate.votes!.total)}</p>
                    <p className="text-sm tabular-nums text-body">{share(candidate.votes!.total).toFixed(2)}%</p>
                  </div>
                </div>
                <div className="mt-3 h-1.5 rounded-full bg-track" aria-hidden="true">
                  <div className="h-full rounded-full" style={{ width: `${Math.max(share(candidate.votes!.total), 0.4)}%`, background: index === 0 ? partyColor(candidate.party) : "#9ec9a8" }} />
                </div>
              </li>
            ))}
            {result.nota && (
              <li className="flex items-center justify-between rounded-2xl border border-dashed border-line p-4 text-sm text-body sm:p-5">
                <span>None of the above (NOTA)</span><span className="tabular-nums">{formatNumber(result.nota.total)} votes</span>
              </li>
            )}
          </ol>
        </section>
      )}
      <DeclaredNote source={source} url={seat.sourceUrl} time={result.readAt} label="Read" />
    </>
  );
}
