import Link from "next/link";

import SeatBoard from "@/components/election/SeatBoard";
import { partyColor } from "@/lib/party-colors";
import { formatNumber, yearOf, type ElectionResults } from "@/lib/results";
import { boardParties, boardSeats, votedAgain } from "@/lib/seat-board";
import { countLargerGaps } from "@/lib/turnout-gap";

// A state's result as a board, with the same seats as a plain list of links under it, and where the figures come from.
// The list works without JavaScript, and gives every seat a link a search engine or screen reader can follow.
export default function StateBoard({ results, countedOn }: { results: ElectionResults; countedOn: string }) {
  const seats = boardSeats(results, countedOn);
  const year = String(yearOf(results.election.id));
  const state = results.seats[0].state;
  const areas = [...new Set(seats.map((seat) => seat.area))];
  const notices = [...new Map(results.seats.flatMap((seat) => votedAgain(seat, countedOn)?.source ?? []).map((source) => [source.title, source])).values()];
  return (
    <div id="winner-list">
      <p className="mb-4 mt-1 text-sm leading-6 text-muted">Tap a seat for its winner, then open it for every candidate and the votes.</p>
      <SeatBoard seats={seats} parties={boardParties(seats)} gaps={countLargerGaps(results.seats)} state={state} year={year} />
      <details className="group mt-8 rounded-[20px] border border-line bg-surface">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 font-semibold text-ink">
          All {seats.length} seats as a list <span className="text-subtle transition-transform group-open:rotate-180" aria-hidden="true">⌄</span>
        </summary>
        <div className="px-5 pb-4">
          {areas.map((area) => (
            <section key={area} aria-label={area} className="mt-3">
              {areas.length > 1 && <h3 className="text-sm font-bold text-ink">{area}</h3>}
              <ul className="divide-y divide-line-soft sm:grid sm:grid-cols-2 sm:gap-x-8 sm:divide-y-0">
                {seats.filter((seat) => seat.area === area).map((seat) => (
                  <li key={seat.slug}>
                    <Link href={seat.href} prefetch={false} className="group/seat flex min-h-11 items-center justify-between gap-3 py-2 text-sm">
                      <span className="min-w-0">
                        <span className="font-semibold text-ink group-hover/seat:underline">{seat.number}. {seat.name}</span>
                        <span className="block text-body"><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-[3px]" style={{ background: partyColor(seat.party) }} aria-hidden="true" />{seat.winner ? `${seat.again ? `${year}: ` : ""}${seat.winner}, ${seat.party}` : "No result"}</span>
                        {seat.again && <span className="block text-xs font-semibold text-you">Bye-election, counted {seat.again}. MLA may have changed.</span>}
                      </span>
                      {seat.margin !== null && <span className="shrink-0 tabular-nums text-muted">by {formatNumber(seat.margin)}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </details>
      <p className="mt-4 text-xs leading-5 text-subtle">
        All figures: <a href={results.source.url} target="_blank" rel="noopener noreferrer" className="underline">{results.source.authority}, {results.source.title} ↗</a>. Turnout and people who didn&apos;t vote are worked out from its voter list and votes cast.
      </p>
      {notices.length > 0 && (
        <details className="mt-3 text-sm text-muted">
          <summary className="cursor-pointer font-semibold text-link">{notices.length === 1 ? "The ECI notice that called this bye-election" : `The ${notices.length} ECI notices that called these bye-elections`}</summary>
          <ul className="mt-2 grid gap-1 pl-4">
            {notices.map((notice) => <li key={notice.title} className="list-disc"><a href={notice.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{notice.title} ↗</a></li>)}
          </ul>
        </details>
      )}
    </div>
  );
}
