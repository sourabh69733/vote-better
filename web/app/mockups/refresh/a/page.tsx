import Link from "next/link";
import MockBar from "../MockBar";
import { devOnly, goaSeats, goaSource, monthLabel, rounds2027 } from "../data";
import HomeA from "./HomeA";

export default function HomeScreenA() {
  devOnly();
  const rounds = rounds2027();
  const seats = goaSeats().map(({ number, name, slug, area, electors }) => ({ number, name, slug, area, electors }));
  return (
    <>
      <MockBar direction="a" screen="home" />
      <main className="rfa-wrap">
        <HomeA rounds={rounds} seats={seats} source={goaSource()} />
        <section className="rfa-section" aria-labelledby="next-heading">
          <h2 id="next-heading" className="rfa-h2">On the calendar</h2>
          <p className="rfa-note">A term end is not a polling date. ECI has not announced dates for any of these.</p>
          <div className="rfa-tickets">
            {rounds.map((round) => {
              const body = (
                <>
                  <div><b>{round.state}</b><span>Assembly · term ends {monthLabel(round.termEnds)}</span></div>
                  <div><span><strong>{round.seats}</strong><em>seats</em></span></div>
                </>
              );
              return round.state === "Goa"
                ? <Link key={round.id} href="/mockups/refresh/a/election" className="rfa-ticket">{body}</Link>
                : <div key={round.id} className="rfa-ticket">{body}</div>;
            })}
          </div>
          <p className="rfa-src">Term ends: <a href={rounds[0].source.url}>{rounds[0].source.title}</a>, {rounds[0].source.publisher}. Checked {rounds[0].source.checkedOn}.</p>
        </section>
      </main>
    </>
  );
}
