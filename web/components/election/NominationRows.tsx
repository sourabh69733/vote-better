import { OpenRow, Party } from "@/components/ballot/Ballot";
import { formatDay } from "@/lib/elections";
import { statusLabel, type NominationCandidate, type Nominations, type NominationSeat } from "@/lib/nominations";
import { partyColor } from "@/lib/party-colors";

// People on ECI's list for one seat, one row each with the same fields. A row opens to what ECI records about them, with
// its source and date. Only ECI's own ballot number is ever shown: before the final list the rows have no number at all.
export default function NominationRows({ candidates, seat, nominations, finalListOut, numbered = false }: {
  candidates: readonly NominationCandidate[]; seat: NominationSeat; nominations: Pick<Nominations, "changedOn" | "source">; finalListOut: boolean; numbered?: boolean;
}) {
  const names = new Map<string, number>();
  for (const { name } of candidates) names.set(name, (names.get(name) ?? 0) + 1);
  return (
    <ol className="b-rows">
      {candidates.map((candidate) => {
        const status = statusLabel(candidate, finalListOut);
        return (
          <li key={`${candidate.sourceName}/${candidate.party}`}>
            <OpenRow n={numbered ? <><span className="sr-only">{`Ballot no. ${candidate.ballot}`}</span><b aria-hidden="true">{candidate.ballot}</b></> : undefined}
              main={<>
                <span className="name">{candidate.name}</span>
                <span className="sub"><Party color={partyColor(candidate.party)}>{candidate.party}</Party></span>
                {names.get(candidate.name)! > 1 && <span className="warn">This name is on the list more than once. Check the party.</span>}
              </>}
              side={candidate.status === "contesting" ? null : status.label}>
              <dl>
                <div className="wide"><dt>{status.label}</dt><dd>{status.meaning}</dd></div>
                <div><dt>Nomination papers filed</dt><dd>{candidate.nominations}</dd></div>
                <div><dt>Name as ECI writes it</dt><dd>{candidate.sourceName}</dd></div>
                <div className="wide">
                  <dt>Source</dt>
                  <dd><a href={seat.sourceUrl} target="_blank" rel="noopener noreferrer" className="b-link">ECI&apos;s list for {seat.name} ↗</a></dd>
                  <dd>{seat.unreadSince ? `Not re-read since ${formatDay(seat.unreadSince)}` : `Last changed here on ${formatDay(nominations.changedOn)}`}</dd>
                </div>
              </dl>
            </OpenRow>
          </li>
        );
      })}
    </ol>
  );
}
