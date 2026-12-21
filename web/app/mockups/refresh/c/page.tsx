import Link from "next/link";
import MockBar from "../MockBar";
import { devOnly, goaSeats, goaSource, goaTotals, num, rounds2027 } from "../data";
import DeckC from "./DeckC";
import { FindC, TurnoutC } from "./PartsC";

export default function HomeScreenC() {
  devOnly();
  const rounds = rounds2027();
  const seats = goaSeats();
  const totals = goaTotals(seats);
  return (
    <>
      <MockBar direction="c" screen="home" />
      <DeckC home="/mockups/refresh/c">
        <section className="rfc-card ink" aria-labelledby="c-home-1">
          <div>
            <p className="rfc-kicker">Early 2027</p>
            <h1 id="c-home-1" className="rfc-title">{rounds.length} states vote next. <em>Is yours one?</em></h1>
            <div className="rfc-chips">
              {rounds.map((round) => round.state === "Goa"
                ? <Link key={round.id} href="/mockups/refresh/c/election">{round.state} · {round.seats} seats</Link>
                : <span key={round.id} title="Only Goa opens in this mockup">{round.state} · {round.seats}</span>)}
            </div>
            <p className="rfc-text">Pick your state for its story. Polling dates are not announced yet. Only Goa opens in this mockup.</p>
            <p className="rfc-src">Seats and term ends: <a href={rounds[0].source.url}>{rounds[0].source.title}</a>, {rounds[0].source.publisher}.</p>
          </div>
        </section>
        <section className="rfc-card violet" aria-labelledby="c-home-2">
          <div>
            <p className="rfc-kicker">Turnout</p>
            <h2 id="c-home-2" className="rfc-title" style={{ fontSize: "clamp(1.6rem, 7vw, 3rem)" }}>About {Math.round(totals.turnout / 10)} of every 10 voters in Goa voted in 2022.</h2>
            <TurnoutC turnout={totals.turnout} polled={num(totals.polled)} electors={num(totals.electors)} />
            <p className="rfc-src">Source: <a href={goaSource().url}>ECI statistical report 10, Goa 2022</a>.</p>
          </div>
        </section>
        <section className="rfc-card lime" aria-labelledby="c-home-3">
          <div>
            <p className="rfc-kicker">Your seat</p>
            <h2 id="c-home-3" className="rfc-title">Find your seat&apos;s story.</h2>
            <FindC seats={seats.map(({ name, slug, number, area }) => ({ name, slug, number, area }))} base="/mockups/refresh/c/seat" />
          </div>
        </section>
        <section className="rfc-card cream" aria-labelledby="c-home-4">
          <div>
            <p className="rfc-kicker">Learn in a minute</p>
            <h2 id="c-home-4" className="rfc-title" style={{ fontSize: "clamp(1.8rem, 8vw, 3.4rem)" }}>Short stories before you vote.</h2>
            <div className="rfc-tiles">
              <div><b>Voting for the first time?</b><small>4 cards · roll, booth, poll day</small></div>
              <div><b>What does an MLA do?</b><small>5 cards · from the Constitution</small></div>
              <div><b>How is a vote counted?</b><small>5 cards · rounds, postal votes, declaration</small></div>
            </div>
            <p className="rfc-text">Finish a story and it gets a tick. Ticks stay in this browser and never score a politician.</p>
          </div>
        </section>
        <section className="rfc-card ink" aria-labelledby="c-home-5">
          <div>
            <p className="rfc-kicker">The rules we keep</p>
            <h2 id="c-home-5" className="rfc-title">Every card names its <em>source.</em></h2>
            <p className="rfc-text">The same fields for every candidate. No scores, no ratings. Not affiliated with any political party.</p>
            <div className="rfc-row"><Link className="rfc-btn" href="/mockups/refresh/c/election">Open Goa&apos;s story →</Link></div>
          </div>
        </section>
      </DeckC>
    </>
  );
}
