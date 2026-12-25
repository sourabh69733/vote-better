import SeatKeys from "@/components/election/SeatKeys";
import SeatTiles from "@/components/election/SeatTiles";
import { yearOf, type ElectionResults } from "@/lib/results";
import { boardParties, boardSeats, votedAgain } from "@/lib/seat-board";
import { countLargerGaps } from "@/lib/turnout-gap";

// A state's result as one small tile per seat, to sort at a glance, then one white key per seat, and where the figures
// come from. Every key is a link, so the keys are also the plain list of seats: without JavaScript they show who won, in
// seat order, the tiles are links in seat order, and the controls are hidden.
export default function StateBoard({ results, countedOn }: { results: ElectionResults; countedOn: string }) {
  const seats = boardSeats(results, countedOn);
  const parties = boardParties(seats);
  const year = String(yearOf(results.election.id));
  const notices = [...new Map(results.seats.flatMap((seat) => votedAgain(seat, countedOn)?.source ?? []).map((source) => [source.title, source])).values()];
  return (
    <div id="winner-list">
      <noscript><style>{".b-needs-js { display: none !important; }"}</style></noscript>
      <SeatTiles seats={seats} parties={parties} year={year} />
      <h3 id="by-name" className="b-sub">Every seat by name</h3>
      <p className="b-note">Tap a seat to see who won, by how much, and everyone who stood.</p>
      <SeatKeys seats={seats} parties={parties} gaps={countLargerGaps(results.seats)} year={year} />
      <p className="b-src">
        All figures: <a href={results.source.url} target="_blank" rel="noopener noreferrer">{results.source.authority}, {results.source.title} ↗</a>. Turnout and people who didn&apos;t vote are worked out from its voter list and votes cast.
      </p>
      {notices.length > 0 && (
        <details className="b-src">
          <summary className="b-link">{notices.length === 1 ? "The ECI notice that called this bye-election" : `The ${notices.length} ECI notices that called these bye-elections`}</summary>
          <ul className="grid gap-1 pl-4">
            {notices.map((notice) => <li key={notice.title} className="list-disc"><a href={notice.url} target="_blank" rel="noopener noreferrer">{notice.title} ↗</a></li>)}
          </ul>
        </details>
      )}
    </div>
  );
}
