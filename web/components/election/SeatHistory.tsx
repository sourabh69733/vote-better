import Link from "next/link";

import { Party } from "@/components/ballot/Ballot";
import { Part } from "@/components/data/Data";
import { ELECTION_INFO, formatNumber, type ResultElectionId, seatHistory, seatHref } from "@/lib/results";
import { partyColor } from "@/lib/party-colors";

// This seat in every election of the same body on the site, newest first.
export default function SeatHistory({ stateSlug, seatSlug, current }: { stateSlug: string; seatSlug: string; current: ResultElectionId }) {
  const history = seatHistory(stateSlug, seatSlug, ELECTION_INFO[current].body);
  if (history.length < 2) return null;
  return (
    <Part headingId="history-heading" title="This seat over the years" lead="Matched by state and seat name. Seats that were renamed or redrawn are not linked.">
      <ol className="d-rows">
        {history.map(({ id, year, seat, winner, partyName }) => {
          const body = (
            <>
              <span className="no">{year}</span>
              <span>
                <span className="name">{winner.name}</span>
                <span className="sub"><Party color={partyColor(winner.party)}>{partyName}</Party></span>
              </span>
              <span className="side">
                {winner.how === "unopposed" ? "Unopposed" : winner.margin !== null ? <>won by <b className="over">{formatNumber(winner.margin)}</b></> : null}
              </span>
            </>
          );
          return <li key={id}>{id === current ? <div aria-current="page" className="d-row n year here">{body}</div> : <Link href={seatHref(seat, id)} className="d-row n year">{body}</Link>}</li>;
        })}
      </ol>
    </Part>
  );
}
