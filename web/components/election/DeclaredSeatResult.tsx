import { Party } from "@/components/ballot/Ballot";
import { Bar, Figures, Part } from "@/components/data/Data";
import DeclaredNote from "@/components/election/DeclaredNote";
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
        <p role="note" className="d-gap mt-6">
          <strong>This result may change.</strong> ECI&apos;s results site stopped marking this seat as declared. This site first saw that on {formatTime(seat.undeclaredSince)}. Below is the last result ECI declared.{" "}
          <a href={seat.sourceUrl} target="_blank" rel="noopener noreferrer">See ECI&apos;s page ↗</a>
        </p>
      )}
      <section className="d-win" aria-labelledby="winner-heading">
        <div className="d-two">
          <div>
            <p className="r-kicker">{result.uncontested ? "Elected unopposed" : "Won the seat"}</p>
            <h2 id="winner-heading" className="d-name">{winner.name}</h2>
            <p className="mt-2"><Party color={partyColor(winner.party)}>{winner.party}</Party></p>
          </div>
          <p>
            {result.margin === null ? "No vote was held, because one candidate was left." : <>Won by <strong className="d-big">{formatNumber(result.margin)} {result.margin === 1 ? "vote" : "votes"}</strong> over {second.name} ({second.party}).</>}
          </p>
        </div>
        {winner.votes && (
          <Figures items={[
            ["Votes", formatNumber(winner.votes.total)],
            ["Share of votes", `${share(winner.votes.total).toFixed(2)}%`],
            ["Candidates", String(result.candidates.length)],
            ["Votes counted", formatNumber(total)],
          ]} />
        )}
      </section>
      {!result.uncontested && (
        <Part headingId="votes-heading" title="Everyone who contested" lead="Ranked by votes. Share is of all votes counted, with NOTA, as on ECI's results site.">
          <ol className="d-rows">
            {result.candidates.map((candidate, index) => (
              <li key={`${candidate.sourceName}/${candidate.party}/${index}`} className="d-row n">
                <span className="no">{index + 1}.</span>
                <span>
                  <span className="name">{candidate.name}</span>
                  <span className="sub"><Party color={partyColor(candidate.party)}>{candidate.party}</Party></span>
                  <span className="sub">{formatNumber(candidate.votes!.evm)} on voting machines, {formatNumber(candidate.votes!.postal)} by post</span>
                </span>
                <span className="side"><b className="over">{formatNumber(candidate.votes!.total)}</b> {share(candidate.votes!.total).toFixed(2)}%</span>
                <Bar percent={share(candidate.votes!.total)} />
              </li>
            ))}
            {result.nota && <li className="d-row"><span>None of the above (NOTA)</span><span className="side">{formatNumber(result.nota.total)} votes</span></li>}
          </ol>
        </Part>
      )}
      <DeclaredNote source={source} url={seat.sourceUrl} time={result.readAt} label="Read" />
    </>
  );
}
