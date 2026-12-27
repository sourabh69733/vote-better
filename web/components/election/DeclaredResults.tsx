import Link from "next/link";

import { Party } from "@/components/ballot/Ballot";
import { Part } from "@/components/data/Data";
import DeclaredNote from "@/components/election/DeclaredNote";
import SeatFilter from "@/components/election/SeatFilter";
import { countState, isSettled, SEAT_STATE, seatsWon, type DeclaredElection, type DeclaredSeat } from "@/lib/declared";
import type { Election } from "@/lib/elections";
import { groupByArea, nominationSeatHref, seatName } from "@/lib/nominations";
import { partyColor } from "@/lib/party-colors";
import { formatShort, type ResultSeat } from "@/lib/results";

const PLAIN_LIST = 12;
const seatsOf = (count: number) => `${count} ${count === 1 ? "seat" : "seats"}`;

function SeatLink({ electionId, seat, name }: { electionId: string; seat: DeclaredSeat; name: string }) {
  const { result } = seat;
  const winner = result?.candidates[0];
  return (
    <Link href={nominationSeatHref(electionId, seat)} className="d-row">
      <span>
        <span className="name">{name}</span>
        <span className="sub">{winner ? winner.name : seat.status !== "declared" && SEAT_STATE[seat.status].label}</span>
        {winner && <span className="sub"><Party color={partyColor(winner.party)}>{winner.party}</Party></span>}
      </span>
      {result && <span className="side">{result.margin === null ? "Uncontested" : <>by <b>{formatShort(result.margin)}</b></>}</span>}
    </Link>
  );
}

// An election's results as ECI declares them, seat by seat. How many seats each party has won is left out
// until no more are expected, so nobody takes a half-finished count for the outcome.
export default function DeclaredResults({ election, declared, last, today }: { election: Election; declared: DeclaredElection; last?: readonly ResultSeat[]; today: string }) {
  const { seats } = declared;
  const settled = isSettled(declared, election, today);
  const done = countState(seats, "declared");
  const waiting = (["counting", "checking", "no-count"] as const).map((status) => ({ status, count: countState(seats, status) })).filter(({ count }) => count > 0);
  const parties = settled ? seatsWon(seats) : [];
  const groups = groupByArea(seats, last);
  const list = (items: readonly DeclaredSeat[]) => items.map((seat) => (
    <li key={`${seat.stateSlug}/${seat.slug}`} data-search={`${seat.name} ${seat.state} ${seat.result ? `${seat.result.candidates[0].name} ${seat.result.candidates[0].party}` : ""}`.toLocaleLowerCase("en-IN")}>
      <SeatLink electionId={election.id} seat={seat} name={seatName(seats, seat)} />
    </li>
  ));
  return (
    <Part headingId="declared-heading" title={settled ? "Results" : "Results so far"} lead={settled && !waiting.length ? `ECI has declared ${seats.length === 1 ? "the seat" : `all ${seats.length} seats`}.` : `ECI has declared ${done} of ${seatsOf(seats.length)}.`}>
      {waiting.length > 0 && (
        <ul className="mb-3 flex flex-wrap gap-2">
          {waiting.map(({ status, count }) => <li key={status} className="r-tag"><span>{count}</span> {SEAT_STATE[status].label.toLowerCase()}</li>)}
        </ul>
      )}
      {!settled && <p className="mb-5 max-w-[44rem]">A seat&apos;s winner appears here after ECI declares it. This page does not show who is leading, and adds up seats by party only when counting is over.</p>}
      {parties.length > 0 && (
        <ul className="d-rows two mb-7" aria-label="Seats won by each party">
          {parties.map(({ party, seats: won }) => (
            <li key={party} className="d-row"><Party color={partyColor(party)}>{party === "Independent" ? "Independents" : party}</Party><b className="text-right">{seatsOf(won)}</b></li>
          ))}
        </ul>
      )}
      {seats.length <= PLAIN_LIST ? <ul className="d-rows two">{list(seats)}</ul> : (
        <>
          <SeatFilter target="declared-list" placeholder={`Seat or winner, e.g. ${groups[0].seats[0].name}`} />
          <div id="declared-list" className="d-groups">
            {groups.map((group) => {
              const groupDone = countState(group.seats, "declared");
              return (
                <details key={group.key} data-state-group className="d-group">
                  <summary>
                    <span className="title">{group.name}</span> <span className="count">{seatsOf(group.seats.length)}</span>
                    {groupDone < group.seats.length && <span className="line">{groupDone ? `${groupDone} declared` : "None declared yet"}</span>}
                  </summary>
                  <ul className="d-rows two">{list(group.seats)}</ul>
                </details>
              );
            })}
          </div>
        </>
      )}
      <DeclaredNote source={declared.source} url={election.resultsUrl ?? declared.source.url} time={declared.changedAt} label="Last changed here" />
    </Part>
  );
}
