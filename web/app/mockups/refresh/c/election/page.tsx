import Link from "next/link";
import MockBar from "../../MockBar";
import { devOnly, goaSeats, goaSource, goaTotals, num } from "../../data";
import DeckC from "../DeckC";
import { FindC, ShareC, WaffleC } from "../PartsC";

export default function ElectionScreenC() {
  devOnly();
  const seats = goaSeats();
  const totals = goaTotals(seats);
  const source = goaSource();
  const tenth = Math.round(totals.turnout / 10);
  const cite = <p className="rfc-src">Source: {source.authority}, <a href={source.url}>{source.title}</a>. Captured {source.capturedAt}.</p>;
  return (
    <>
      <MockBar direction="c" screen="election" />
      <DeckC home="/mockups/refresh/c">
        <section className="rfc-card ink" aria-labelledby="c-el-1">
          <div>
            <p className="rfc-kicker">Goa · state assembly · 40 seats</p>
            <h1 id="c-el-1" className="rfc-title">Goa votes again by <em>March 2027.</em></h1>
            <p><span className="rfc-stamp">Dates not announced</span></p>
            <p className="rfc-text">ECI usually announces dates four to six weeks before polling. Until then, here is how Goa voted last time, in five cards.</p>
          </div>
        </section>
        <section className="rfc-card cream" aria-labelledby="c-el-2">
          <div>
            <p className="rfc-kicker">Last time · 2022</p>
            <h2 id="c-el-2" className="rfc-title" style={{ fontSize: "clamp(1.8rem, 8vw, 3.4rem)" }}>40 seats, one dot each.</h2>
            <WaffleC seats={seats.map(({ slug, number, winner }) => ({ slug, number, winner }))} />
            <p className="rfc-text">A majority is 21 of 40. On counting day a dot stays hatched until its seat is declared. Leads are never shown.</p>
            {cite}
          </div>
        </section>
        <section className="rfc-card violet" aria-labelledby="c-el-3">
          <div>
            <p className="rfc-kicker">The closest seat</p>
            <p className="rfc-huge">{num(totals.closest.margin)}</p>
            <h2 id="c-el-3" className="rfc-title" style={{ fontSize: "clamp(1.5rem, 6.5vw, 2.6rem)" }}>votes decided {totals.closest.name}.</h2>
            <p className="rfc-text">{num(totals.closest.polled)} people voted there. The top two were {num(totals.closest.winner.votes)} and {num(totals.closest.runnerUp.votes)}.</p>
            <div className="rfc-row"><Link className="rfc-btn" href={`/mockups/refresh/c/seat/${totals.closest.slug}`}>Open {totals.closest.name} →</Link></div>
            <ShareC what={`${totals.closest.margin} votes decided ${totals.closest.name}`} />
            {cite}
          </div>
        </section>
        <section className="rfc-card lime" aria-labelledby="c-el-4">
          <div>
            <p className="rfc-kicker">Turnout</p>
            <h2 id="c-el-4" className="rfc-title">{tenth} in 10 voted.</h2>
            <div className="rfc-people" role="img" aria-label={`${tenth} of 10`}>{Array.from({ length: 10 }, (_, index) => <i key={index} data-on={index < tenth} style={{ ["--i" as string]: index }} />)}</div>
            <p className="rfc-text"><b>{num(totals.polled)}</b> of {num(totals.electors)} voters, a turnout of {totals.turnout.toFixed(1)}%. {totals.candidates} candidates stood across the 40 seats.</p>
            <ShareC what={`${tenth} in 10 voted in Goa`} />
            {cite}
          </div>
        </section>
        <section className="rfc-card ink" aria-labelledby="c-el-5">
          <div>
            <p className="rfc-kicker">Your turn</p>
            <h2 id="c-el-5" className="rfc-title">Now find <em>your seat.</em></h2>
            <FindC seats={seats.map(({ name, slug, number, area }) => ({ name, slug, number, area }))} base="/mockups/refresh/c/seat" />
          </div>
        </section>
      </DeckC>
    </>
  );
}
