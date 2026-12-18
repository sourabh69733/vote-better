import Link from "next/link";

import { KIND_LABEL } from "@/components/election/NominationSeat";
import SeatFilter from "@/components/election/SeatFilter";
import { SectionHeading } from "@/components/ui";
import { formatDay } from "@/lib/elections";
import { finalListCount, groupByArea, nominationSeatHref, seatName, seatProgress, type NominationSeat, type Nominations } from "@/lib/nominations";
import type { ResultSeat } from "@/lib/results";

// A handful of seats, as in a bye-election, reads best as one plain list.
const PLAIN_LIST = 12;

function SeatLink({ electionId, seat, name, detail }: { electionId: string; seat: NominationSeat; name: string; detail: string }) {
  const progress = seatProgress(seat);
  return (
    <Link href={nominationSeatHref(electionId, seat)} className="group/seat flex items-center justify-between gap-3 rounded-2xl border border-line-soft bg-surface p-4 hover:border-line-strong">
      <span className="min-w-0">
        <span className="block font-semibold text-ink group-hover/seat:underline">{name}</span>
        <span className="block truncate text-sm text-body">{detail}</span>
        {seat.unreadSince && seat.papers && <span className="mt-1 block text-xs font-semibold text-you">May be out of date, not re-read since {formatDay(seat.unreadSince)}</span>}
      </span>
      <span className="shrink-0 text-right text-sm text-muted">
        {progress.count !== null && <span className="block text-lg font-semibold tabular-nums text-ink">{progress.count || "None"}</span>}{progress.label}
      </span>
    </Link>
  );
}

// The seats in an election that have candidate lists, for the election page. A whole state is grouped by
// Lok Sabha seat, as last time's results are, with a search box; `last` is those results.
export default function NominationSeats({ electionId, nominations, last }: { electionId: string; nominations: Nominations; last?: readonly ResultSeat[] }) {
  const { seats } = nominations;
  const final = finalListCount(seats);
  const unread = seats.filter((seat) => seat.unreadSince).length;
  const heading = (
    <SectionHeading id="candidates-heading" title="Candidates"
      lead={`Who filed nominations in each seat, and who is on the ballot. ${final === seats.length ? "" : `The final list is out in ${final} of ${seats.length} seats. `}${unread ? `ECI's list could not be read for ${unread} ${unread === 1 ? "seat" : "seats"}, marked below. ` : ""}From ECI, last changed here on ${formatDay(nominations.changedOn)}.`} />
  );
  if (seats.length <= PLAIN_LIST) {
    return (
      <section className="mt-8" aria-labelledby="candidates-heading">
        {heading}
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {seats.map((seat) => <li key={`${seat.stateSlug}/${seat.slug}`}><SeatLink electionId={electionId} seat={seat} name={seatName(seats, seat)} detail={`${KIND_LABEL[seat.kind]}, ${seat.state}`} /></li>)}
        </ul>
      </section>
    );
  }
  const groups = groupByArea(seats, last);
  return (
    <section className="mt-8" aria-labelledby="candidates-heading">
      {heading}
      <div className="mt-5"><SeatFilter target="candidate-list" placeholder={`Type a seat or area, e.g. ${groups[0].name}`} /></div>
      <div id="candidate-list" className="mt-4 grid gap-3">
        {groups.map((group) => {
          const groupFinal = finalListCount(group.seats);
          const groupUnread = group.seats.filter((seat) => seat.unreadSince).length;
          return (
            <details key={group.key} data-state-group className="group rounded-[20px] border border-line bg-surface">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-ink">
                <span>
                  {group.name} <span className="ml-2 text-sm font-normal text-subtle">{group.seats.length} {group.seats.length === 1 ? "seat" : "seats"}</span>
                  {groupFinal < group.seats.length && <span className="block text-xs font-normal text-muted">{groupFinal ? `Final list out in ${groupFinal}` : "Final lists not out yet"}</span>}
                  {groupUnread > 0 && <span className="block text-xs font-semibold text-you">{groupUnread} {groupUnread === 1 ? "list" : "lists"} could not be read</span>}
                </span>
                <span className="text-subtle transition-transform group-open:rotate-180" aria-hidden="true">⌄</span>
              </summary>
              <ul className="grid gap-2 p-3 sm:grid-cols-2">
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
    </section>
  );
}
