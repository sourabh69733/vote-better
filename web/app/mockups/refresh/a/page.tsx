import Link from "next/link";
import MockBar from "../MockBar";
import { dayLabel, devOnly, goaSeats, goaSource, monthLabel, rounds2027 } from "../data";
import HomeA, { InkA } from "./HomeA";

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
          <h2 id="next-heading" className="rfa-h2">States that vote next</h2>
          <p className="rfa-note">ECI has not announced polling dates for any of these. The month is when the current house&apos;s term ends.</p>
          <div className="rfa-tickets">
            {rounds.map((round) => {
              const body = (
                <>
                  <div><b>{round.state}</b><span>Term ends {monthLabel(round.termEnds)}</span></div>
                  <div><strong>{round.seats}</strong><span>seats</span></div>
                </>
              );
              return round.state === "Goa"
                ? <Link key={round.id} href="/mockups/refresh/a/election" className="rfa-ticket">{body}</Link>
                : <div key={round.id} className="rfa-ticket">{body}</div>;
            })}
          </div>
          <p className="rfa-src">Term ends: <a href={rounds[0].source.url}>{rounds[0].source.title}</a>, {rounds[0].source.publisher}. Checked {dayLabel(rounds[0].source.checkedOn)}.</p>
        </section>
        <InkA />
      </main>
    </>
  );
}
