import { Party } from "@/components/ballot/Ballot";
import SeatKeys from "@/components/election/SeatKeys";
import { OPEN_STATES, type CountBoard as Count, type OpenState } from "@/lib/count-board";
import { formatTime, type DeclaredElection } from "@/lib/declared";
import { formatDay, type Election } from "@/lib/elections";

// What each group of seats without a result is waiting for.
const WAITING: Record<OpenState, (count: number) => string> = {
  counting: () => "still being counted. ECI has not declared a result",
  checking: () => "declared by ECI, and being checked here before it is shown",
  "no-count": () => "with no count reported. Counting may not have started, or the poll may have been put off. ECI's results site does not say which",
  missing: (count) => `missing here. The results this site read from ECI leave ${count === 1 ? "it" : "them"} out`,
};
const seatsOf = (count: number) => `${count} ${count === 1 ? "seat" : "seats"}`;

// A state's count on its keys. The top answers how many seats are declared and who has won them, from declared seats
// only. There is no leader, no projection and no majority line while a seat is still open.
export default function CountBoard({ election, declared, count, today }: { election: Election; declared: DeclaredElection; count: Count; today: string }) {
  const total = count.seats.length;
  const open = total - count.declared;
  const waiting = OPEN_STATES.filter((state) => count.open[state] > 0);
  const over = Boolean(election.countingOn && today > election.countingOn);
  const eci = <a href={election.resultsUrl ?? declared.source.url} target="_blank" rel="noopener noreferrer">ECI&apos;s results site ↗</a>;
  return (
    <section className="mt-7" aria-labelledby="declared-heading">
      <h2 id="declared-heading" className="b-h2">{!open ? `All ${seatsOf(total)} declared` : count.declared ? `${count.declared} of ${seatsOf(total)} declared` : "No seat declared yet"}</h2>
      <p className="b-note">
        From {eci}. Last changed here {formatTime(declared.changedAt)}. {open > 0 && <>This page is not live. It can be hours behind, so check ECI&apos;s site for anything newer.</>}
      </p>

      {count.parties.length > 0 && (
        <>
          <h3 className="b-sub">{open ? "Won so far" : "Seats won"}</h3>
          {open > 0 && <p className="b-note">Declared seats only. {count.settled ? `${seatsOf(open)} ${open === 1 ? "has" : "have"} no result.` : <><b>This is not the final result:</b> {seatsOf(open)} {open === 1 ? "is" : "are"} still open.</>}</p>}
          <ul className="d-rows two mt-3" aria-label={open ? "Seats won so far by each party" : "Seats won by each party"}>
            {count.parties.map((party) => (
              <li key={party.code} className="d-row">
                <Party color={party.color}>{party.code === "IND" ? "Independents" : party.short === party.name ? party.name : `${party.name} (${party.short})`}</Party>{" "}
                <b className="text-right">{seatsOf(party.seats)}</b>
              </li>
            ))}
          </ul>
          {!open && <p className="b-note">{Math.floor(total / 2) + 1} seats is a majority.</p>}
        </>
      )}

      {waiting.length > 0 && (
        <>
          <h3 className="b-sub">{count.settled ? "No result" : "Still open"}</h3>
          {over && !count.settled && <p className="b-note">Counting day was {formatDay(election.countingOn!)}. These seats had no result when this page last changed.</p>}
          <ul className="b-open">
            {waiting.map((state) => <li key={state}><b>{seatsOf(count.open[state])}</b> {WAITING[state](count.open[state])}.</li>)}
          </ul>
        </>
      )}
      {count.mayChange > 0 && (
        <p className="b-status strong"><b>{seatsOf(count.mayChange)} may change.</b> ECI stopped marking {count.mayChange === 1 ? "it" : "them"} as declared after this site read the result. {count.mayChange === 1 ? "It is" : "They are"} counted above and marked below.</p>
      )}

      <noscript><style>{".b-needs-js { display: none !important; }"}</style></noscript>
      <h3 id="by-name" className="b-sub">Every seat</h3>
      <p className="b-note">
        {open > 0 && "A dashed key has no result here. "}
        {count.declared > 0 && `${open ? "The others have" : "Each key has"} the winner, their party and how many votes they won by. `}
        {open > 0 && "Nobody is shown as leading. "}
        Tap a seat for {count.declared ? "its candidates and their votes" : "its candidates"}.
      </p>
      <SeatKeys seats={count.seats} parties={count.parties} year={(election.polls[0]?.date ?? declared.changedAt).slice(0, 4)} />
      <p className="b-src">{declared.source.disclaimer} ECI takes these pages down some months after the count. This site will replace these figures with the statistical report once it is out.</p>
    </section>
  );
}
