import MockBar from "../../MockBar";
import { devOnly, goaSeats, goaSource, goaTotals, num } from "../../data";
import BoardB from "../BoardB";

export default function ElectionScreenB() {
  devOnly();
  const seats = goaSeats();
  const totals = goaTotals(seats);
  const source = goaSource();
  return (
    <>
      <MockBar direction="b" screen="election" />
      <main className="rfb-wrap">
        <p className="rfb-eyebrow">State assembly · dates not announced</p>
        <h1 className="rfb-h1">Goa, <mark>40 tiles</mark></h1>
        <p className="rfb-lead">Goa votes again by March 2027. Until the candidates are out, this board shows how each seat went in 2022, when {num(totals.polled)} people voted ({totals.turnout.toFixed(1)}% turnout).</p>
        <BoardB seats={seats} />
        <p className="rfb-src">Source: {source.authority}, <a href={source.url}>{source.title}</a>. Captured {source.capturedAt}. Margins and turnout are calculated from ECI&apos;s figures.</p>
      </main>
    </>
  );
}
