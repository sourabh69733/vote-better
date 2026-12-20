import MockBar from "../../MockBar";
import { devOnly, goaSeats, goaSource, goaTotals, num } from "../../data";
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
        <p className="rfa-kicker">State assembly · 40 seats</p>
        <h1 className="rfa-h1">Goa votes in 2027</h1>
        <p style={{ marginTop: 14 }}><span className="rfa-stamp">Dates not announced</span></p>
        <p className="rfa-lead">The house&apos;s term ends in March 2027. ECI usually announces dates four to six weeks before polling. Until then, this is how Goa voted last time: {num(totals.polled)} of {num(totals.electors)} voters turned up ({totals.turnout.toFixed(1)}%), choosing among {totals.candidates} candidates.</p>
        <section className="rfa-section" aria-labelledby="panel-heading">
          <h2 id="panel-heading" className="rfa-h2">The panel</h2>
          <p className="rfa-note">One key per seat. Press a key to open its ballot.</p>
          <PanelA seats={seats} />
        </section>
        {again.length > 0 && (
          <p className="rfa-hatch rfa-section">
            <strong>{again.map((seat) => seat.name).join(", ")} voted again in a bye-election since 2022,</strong> so the MLA there may have changed. ECI has taken that result page down, so it is not on this site yet.
          </p>
        )}
        <p className="rfa-src rfa-section">Source: {source.authority}, <a href={source.url}>{source.title}</a>. Captured {source.capturedAt}.</p>
      </main>
    </>
  );
}
