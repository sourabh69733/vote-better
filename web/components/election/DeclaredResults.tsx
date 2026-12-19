import Link from "next/link";

import DeclaredNote from "@/components/election/DeclaredNote";
import SeatFilter from "@/components/election/SeatFilter";
import { SectionHeading } from "@/components/ui";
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
    <Link href={nominationSeatHref(electionId, seat)} className="group/seat flex items-center gap-3 rounded-2xl border border-line-soft bg-surface p-4 hover:border-line-strong">
      <span className={`h-9 w-1.5 shrink-0 rounded-full ${winner ? "" : "bg-track"}`} style={winner ? { background: partyColor(winner.party) } : undefined} aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink group-hover/seat:underline">{name}</span>
        <span className="block text-sm text-body">{winner ? winner.name : seat.status !== "declared" && SEAT_STATE[seat.status].label}</span>
        {winner && <span className="block text-xs text-muted">{winner.party}</span>}
      </span>
      {result && (
        <span className="shrink-0 text-right text-xs text-muted">
          {result.margin === null ? "Uncontested" : <>by <span className="font-semibold tabular-nums text-ink">{formatShort(result.margin)}</span></>}
        </span>
      )}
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
    <section className="mt-8" aria-labelledby="declared-heading">
      <SectionHeading id="declared-heading" title={settled ? "Results" : "Results so far"} lead={settled && !waiting.length ? `ECI has declared ${seats.length === 1 ? "the seat" : `all ${seats.length} seats`}.` : `ECI has declared ${done} of ${seatsOf(seats.length)}.`} />
      {waiting.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2 text-sm">
          {waiting.map(({ status, count }) => <li key={status} className="rounded-full bg-track px-3 py-1 text-body"><span className="font-semibold tabular-nums text-ink">{count}</span> {SEAT_STATE[status].label.toLowerCase()}</li>)}
        </ul>
      )}
      {!settled && <p className="mt-3 max-w-2xl text-sm leading-6 text-body">A seat&apos;s winner appears here after ECI declares it. This page does not show who is leading, and adds up seats by party only when counting is over.</p>}
      {parties.length > 0 && (
        <ul className="mt-4 grid gap-2 sm:grid-cols-2" aria-label="Seats won by each party">
          {parties.map(({ party, seats: won }) => (
            <li key={party} className="flex items-center gap-3 rounded-2xl border border-line-soft bg-surface p-3">
              <span className="h-8 w-1.5 shrink-0 rounded-full" style={{ background: partyColor(party) }} aria-hidden="true" />
              <span className="min-w-0 flex-1 text-sm text-body">{party === "Independent" ? "Independents" : party}</span>
              <span className="shrink-0 font-semibold tabular-nums text-ink">{seatsOf(won)}</span>
            </li>
          ))}
        </ul>
      )}
      {seats.length <= PLAIN_LIST ? <ul className="mt-4 grid gap-2 sm:grid-cols-2">{list(seats)}</ul> : (
        <>
          <div className="mt-5"><SeatFilter target="declared-list" placeholder={`Seat or winner, e.g. ${groups[0].seats[0].name}`} /></div>
          <div id="declared-list" className="mt-4 grid gap-3">
            {groups.map((group) => {
              const groupDone = countState(group.seats, "declared");
              return (
                <details key={group.key} data-state-group className="group rounded-[20px] border border-line bg-surface">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-ink">
                    <span>
                      {group.name} <span className="ml-2 text-sm font-normal text-subtle">{seatsOf(group.seats.length)}</span>
                      {groupDone < group.seats.length && <span className="block text-xs font-normal text-muted">{groupDone ? `${groupDone} declared` : "None declared yet"}</span>}
                    </span>
                    <span className="text-subtle transition-transform group-open:rotate-180" aria-hidden="true">⌄</span>
                  </summary>
                  <ul className="grid gap-2 p-3 sm:grid-cols-2">{list(group.seats)}</ul>
                </details>
              );
            })}
          </div>
        </>
      )}
      <DeclaredNote source={declared.source} url={election.resultsUrl ?? declared.source.url} time={declared.changedAt} label="Last changed here" />
    </section>
  );
}
