import MockBar from "../../MockBar";
import { dayLabel, devOnly, goaGaps, goaParties, goaSeats, goaSource, goaTotals, num } from "../../data";
import PanelA from "../PanelA";

export default function ElectionScreenA() {
  devOnly();
  const seats = goaSeats();
  const totals = goaTotals(seats);
  const source = goaSource();
  const again = seats.filter((seat) => seat.votedAgain);
  return (
    <>
      <MockBar direction="a" screen="election" />
      <main className="rfa-wrap">
        <p className="rfa-kicker">State assembly · {seats.length} seats</p>
        <h1 className="rfa-h1">Goa votes in 2027</h1>
        <p className="rfa-status"><b>Dates not announced yet.</b> The current house&apos;s term ends in March 2027. ECI usually announces dates four to six weeks before polling.</p>
        <section className="rfa-section" aria-labelledby="seats-heading">
          <h2 id="seats-heading" className="rfa-h2">All {seats.length} seats, as they voted in 2022</h2>
          <p className="rfa-note">Tap a seat to see who won and everyone who stood. {num(totals.polled)} of {num(totals.electors)} people on the voter list voted, {totals.turnout.toFixed(1)}%.</p>
          <PanelA seats={seats} parties={goaParties(seats)} gaps={goaGaps()} />
        </section>
        {again.map((seat) => (
          <p key={seat.slug} className="rfa-status strong rfa-section">
            <b>{seat.name} voted again in a bye-election since 2022,</b> so the MLA there may have changed. ECI has taken that result page down, so it is not on this site yet.
          </p>
        ))}
        <p className="rfa-src rfa-section">Source: {source.authority}, <a href={source.url}>{source.title}</a>. Captured {dayLabel(source.capturedAt)}. Margins, turnout and people who didn&apos;t vote are worked out from ECI&apos;s figures.</p>
      </main>
    </>
  );
}
