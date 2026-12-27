import { Part, SeatRow } from "@/components/data/Data";
import { KIND_LABEL } from "@/components/election/NominationSeat";
import SeatFilter from "@/components/election/SeatFilter";
import { formatDay } from "@/lib/elections";
import { finalListCount, groupByArea, nominationSeatHref, seatName, seatProgress, type NominationSeat, type Nominations } from "@/lib/nominations";
import type { ResultSeat } from "@/lib/results";

// A handful of seats, as in a bye-election, reads best as one plain list.
const PLAIN_LIST = 12;

function SeatLink({ electionId, seat, name, detail }: { electionId: string; seat: NominationSeat; name: string; detail: string }) {
  const progress = seatProgress(seat);
  return (
    <SeatRow href={nominationSeatHref(electionId, seat)} name={name} line={detail}
      note={seat.unreadSince && seat.papers && `May be out of date, not re-read since ${formatDay(seat.unreadSince)}`}
      side={<>{progress.count !== null && <b className="over">{progress.count || "None"}</b>} {progress.label}</>} />
  );
}

// The seats in an election that have candidate lists, for the election page. A whole state is grouped by
// Lok Sabha seat, as last time's results are, with a search box; `last` is those results.
export default function NominationSeats({ electionId, nominations, last }: { electionId: string; nominations: Nominations; last?: readonly ResultSeat[] }) {
  const { seats } = nominations;
  const final = finalListCount(seats);
  const unread = seats.filter((seat) => seat.unreadSince).length;
  const heading = {
    headingId: "candidates-heading", title: "Candidates",
    lead: `Who filed nominations in each seat, and who is on the ballot. ${final === seats.length ? "" : `The final list is out in ${final} of ${seats.length} seats. `}${unread ? `ECI's list could not be read for ${unread} ${unread === 1 ? "seat" : "seats"}, marked below. ` : ""}From ECI, last changed here on ${formatDay(nominations.changedOn)}.`,
  };
  if (seats.length <= PLAIN_LIST) {
    return (
      <Part {...heading}>
        <ul className="d-rows two">
          {seats.map((seat) => <li key={`${seat.stateSlug}/${seat.slug}`}><SeatLink electionId={electionId} seat={seat} name={seatName(seats, seat)} detail={`${KIND_LABEL[seat.kind]}, ${seat.state}`} /></li>)}
        </ul>
      </Part>
    );
  }
  const groups = groupByArea(seats, last);
  return (
    <Part {...heading}>
      <SeatFilter target="candidate-list" placeholder={`Type a seat or area, e.g. ${groups[0].name}`} />
      <div id="candidate-list" className="d-groups">
        {groups.map((group) => {
          const groupFinal = finalListCount(group.seats);
          const groupUnread = group.seats.filter((seat) => seat.unreadSince).length;
          return (
            <details key={group.key} data-state-group className="d-group">
              <summary>
                <span className="title">{group.name}</span> <span className="count">{group.seats.length} {group.seats.length === 1 ? "seat" : "seats"}</span>
                {groupFinal < group.seats.length && <span className="line">{groupFinal ? `Final list out in ${groupFinal}` : "Final lists not out yet"}</span>}
                {groupUnread > 0 && <b className="line">{groupUnread} {groupUnread === 1 ? "list" : "lists"} could not be read</b>}
              </summary>
              <ul className="d-rows two">
                {group.seats.map((seat) => (
                  <li key={`${seat.stateSlug}/${seat.slug}`} data-search={`${seat.name} ${group.name} ${seat.state}`.toLocaleLowerCase("en-IN")}>
                    <SeatLink electionId={electionId} seat={seat} name={seatName(seats, seat)} detail={`${KIND_LABEL[seat.kind]} ${seat.number}`} />
                  </li>
                ))}
              </ul>
            </details>
          );
        })}
      </div>
    </Part>
  );
}
