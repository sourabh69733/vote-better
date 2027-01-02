import { Part, SeatRow } from "@/components/data/Data";
import { KIND_LABEL } from "@/components/election/NominationSeat";
import SeatFilter from "@/components/election/SeatFilter";
import { formatDay } from "@/lib/elections";
import { ECI_LISTS, finalListCount, groupByArea, nominationSeatHref, seatName, seatProgress, seatsWithoutList, type NominationSeat, type Nominations } from "@/lib/nominations";
import { seatHref, type ResultElectionId, type ResultSeat } from "@/lib/results";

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
// Lok Sabha seat, as last time's results are, with a search box; `last` is those results. A seat that voted last time
// and has no list keeps its row, which says so and opens last time's page.
export default function NominationSeats({ electionId, nominations, last }: { electionId: string; nominations: Nominations; last?: { id: ResultElectionId; seats: readonly ResultSeat[] } }) {
  const { seats } = nominations;
  const missing = seatsWithoutList(seats, last?.seats);
  const total = seats.length + missing.length;
  const final = finalListCount(seats);
  const unread = seats.filter((seat) => seat.unreadSince).length;
  const heading = {
    headingId: "candidates-heading", title: "Candidates",
    lead: `Who filed nominations in each seat, and who is on the ballot. ${final === total ? "" : `The final list is out in ${final} of ${total} seats. `}${missing.length ? `${missing.length} ${missing.length === 1 ? "seat has" : "seats have"} no list here yet, marked below. That does not mean nobody is standing there. ` : ""}${unread ? `ECI's list could not be read for ${unread} ${unread === 1 ? "seat" : "seats"}, marked below. ` : ""}From ECI, last changed here on ${formatDay(nominations.changedOn)}.`,
  };
  if (total <= PLAIN_LIST) {
    return (
      <Part {...heading}>
        <ul className="d-rows two">
          {seats.map((seat) => <li key={`${seat.stateSlug}/${seat.slug}`}><SeatLink electionId={electionId} seat={seat} name={seatName(seats, seat)} detail={`${KIND_LABEL[seat.kind]}, ${seat.state}`} /></li>)}
        </ul>
      </Part>
    );
  }
  const rows = [
    ...seats.map((seat) => ({ ...seat, listed: seat as NominationSeat | null, last: null as ResultSeat | null })),
    ...missing.map((seat) => ({ kind: "assembly" as const, state: seat.state, stateSlug: seat.stateSlug, number: seat.number!, name: seat.name, slug: seat.slug, listed: null, last: seat })),
  ].sort((a, b) => (missing.length ? a.number - b.number : 0));
  const groups = groupByArea(rows, last?.seats);
  return (
    <Part {...heading}>
      <SeatFilter target="candidate-list" placeholder={`Type a seat or area, e.g. ${groups[0].name}`} />
      {missing.length > 0 && <p className="d-small mb-3">A seat with no list opens its last result. <a href={ECI_LISTS} target="_blank" rel="noopener noreferrer">See ECI&apos;s candidate lists ↗</a></p>}
      <div id="candidate-list" className="d-groups">
        {groups.map((group) => {
          const listed = group.seats.flatMap((seat) => seat.listed ?? []);
          const groupFinal = finalListCount(listed);
          const groupUnread = listed.filter((seat) => seat.unreadSince).length;
          const groupMissing = group.seats.length - listed.length;
          return (
            <details key={group.key} data-state-group className="d-group">
              <summary>
                <span className="title">{group.name}</span> <span className="count">{group.seats.length} {group.seats.length === 1 ? "seat" : "seats"}</span>
                {groupFinal < group.seats.length && <span className="line">{groupFinal ? `Final list out in ${groupFinal}` : "Final lists not out yet"}</span>}
                {groupUnread > 0 && <b className="line">{groupUnread} {groupUnread === 1 ? "list" : "lists"} could not be read</b>}
                {groupMissing > 0 && <b className="line">{groupMissing} {groupMissing === 1 ? "seat has" : "seats have"} no list here yet</b>}
              </summary>
              <ul className="d-rows two">
                {group.seats.map((seat) => (
                  <li key={`${seat.stateSlug}/${seat.slug}`} data-search={`${seat.name} ${group.name} ${seat.state}`.toLocaleLowerCase("en-IN")}>
                    {seat.listed
                      ? <SeatLink electionId={electionId} seat={seat.listed} name={seatName(seats, seat)} detail={`${KIND_LABEL[seat.kind]} ${seat.number}`} />
                      : <SeatRow href={seatHref(seat.last!, last!.id)} name={seat.name} line={`${KIND_LABEL[seat.kind]} ${seat.number}`} side="No list here yet" />}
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
