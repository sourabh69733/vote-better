import Link from "next/link";

import { NotCollected } from "@/components/ui";
import { declaredAfter } from "@/lib/declared";
import { formatDay } from "@/lib/elections";
import { nominationSeatHref } from "@/lib/nominations";
import { ELECTION_INFO, latestResult, pendingByElections, seatHref, type ResultElectionId, type ResultSeat } from "@/lib/results";

// What has happened in a seat since the result on this page, newest facts first, so nobody takes it for today's.
export default function SeatNotices({ id, seat }: { id: ResultElectionId; seat: ResultSeat }) {
  const { body } = ELECTION_INFO[id];
  const newer = latestResult(seat.stateSlug, seat.slug, body);
  const declared = declaredAfter(seat, id);
  const pending = body === "assembly" ? pendingByElections(seat, id) : [];
  return (
    <>
      {newer && newer.id !== id && (
        <p className="mt-6 rounded-2xl border border-you bg-you-soft p-4 text-sm leading-6 text-body">
          <strong className="text-ink">There is a newer result for this seat.</strong>{" "}
          <Link href={seatHref(newer.seat, newer.id)} className="font-semibold text-link underline">{ELECTION_INFO[newer.id].label}: {newer.winner?.name ?? "see result"}</Link>
        </p>
      )}
      {declared && (
        <p className="mt-6 rounded-2xl border border-you bg-you-soft p-4 text-sm leading-6 text-body">
          <strong className="text-ink">This seat has voted again.</strong>{" "}
          <Link href={nominationSeatHref(declared.election.id, declared.seat)} className="font-semibold text-link underline">See the {declared.election.countingOn!.slice(0, 4)} result: {declared.seat.result!.candidates[0].name}</Link>
        </p>
      )}
      {pending.map((election) => (
        <NotCollected key={election.id} title={`A bye-election was held here on ${formatDay(election.polls[0].date)}.`} className="mt-6">
          Its official return is waiting for review on this site, so the MLA shown below may have changed.{" "}
          <a href={election.sources.at(-1)!.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-link underline">See the official return ↗</a>
        </NotCollected>
      ))}
    </>
  );
}
