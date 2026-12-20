import Link from "next/link";
import { notFound } from "next/navigation";
import MockBar from "../../../MockBar";
import { devOnly, goaCandidates, goaSeats, goaSource, num, ordinal } from "../../../data";
import DeckB from "../../DeckB";

export default async function SeatScreenB({ params }: { params: Promise<{ seat: string }> }) {
  devOnly();
  const { seat: slug } = await params;
  const seats = goaSeats();
  const seat = seats.find((item) => item.slug === slug);
  if (!seat) notFound();
  const candidates = goaCandidates(slug);
  const source = goaSource();
  const previous = seats.find((item) => item.number === seat.number - 1);
  const next = seats.find((item) => item.number === seat.number + 1);
  const of100 = Math.round(seat.turnout);
  return (
    <>
      <MockBar direction="b" screen="seat" />
      <main className="rfb-wrap">
        <nav className="rfb-crumbs" aria-label="Seats">
          <Link href="/mockups/refresh/b/election">← Goa board</Link>
          <span>
            {previous && <Link href={`/mockups/refresh/b/seat/${previous.slug}`}>← {previous.name}</Link>}
            {next && <Link href={`/mockups/refresh/b/seat/${next.slug}`} style={{ marginLeft: 14 }}>{next.name} →</Link>}
          </span>
        </nav>
        <div className="rfb-seat-head">
          <span className="rfb-seat-no" aria-hidden="true">{seat.number}</span>
          <div>
            <p className="rfb-eyebrow">Goa · assembly seat {seat.number} · {seat.area}</p>
            <h1 className="rfb-h1" style={{ marginTop: 2, fontSize: "clamp(2.2rem, 9vw, 4rem)" }}>{seat.name}</h1>
          </div>
        </div>

        <div className="rfb-facts">
          <section className="rfb-card rfb-edge wide" style={{ ["--c" as string]: seat.winner.color }} aria-labelledby="won-heading">
            <p className="rfb-label">Won the seat in 2022</p>
            <h2 id="won-heading" className="rfb-h2" style={{ marginTop: 4 }}>{seat.winner.name}</h2>
            <p className="rfb-chip"><i style={{ ["--c" as string]: seat.winner.color }} />{seat.winner.partyName}</p>
            <p>{num(seat.winner.votes)} votes, {seat.winner.share}% of valid votes. Second was {seat.runnerUp.name} ({seat.runnerUp.partyName}) with {num(seat.runnerUp.votes)}.</p>
            {seat.votedAgain && <p style={{ fontWeight: 700 }}>This seat voted again in a bye-election counted on {seat.votedAgain.countedOn}, so the MLA may have changed. That result is not on this site yet.</p>}
          </section>
          <section className="rfb-card dark" aria-label="Margin">
            <p className="rfb-label">Decided by</p>
            <p className="rfb-big">{num(seat.margin)}</p>
            <p>votes. The {ordinal(seat.marginRank)} closest of 40 seats.</p>
            <div className="rfb-ticks" aria-hidden="true">{seats.map((item) => <i key={item.slug} data-on={item.marginRank === seat.marginRank} style={{ order: item.marginRank }} />)}</div>
          </section>
          <section className="rfb-card" aria-label="Turnout">
            <p className="rfb-label">Turnout</p>
            <p className="rfb-big">{seat.turnout.toFixed(1)}%</p>
            <p>{num(seat.polled)} of {num(seat.electors)} voters.</p>
            <div className="rfb-waffle" role="img" aria-label={`About ${of100} of every 100 voters`}>{Array.from({ length: 100 }, (_, index) => <i key={index} data-on={index < of100} />)}</div>
          </section>
        </div>

        <section className="rfb-section" aria-labelledby="next-heading">
          <div className="rfb-card hatch">
            <h2 id="next-heading" className="rfb-h2">2027 candidates: not out yet</h2>
            <p>They appear here in ballot order, on the same cards, once nominations close. Sharing the list pauses for the 48 hours before voting ends.</p>
          </div>
        </section>

        <section className="rfb-section" aria-labelledby="deck-heading">
          <h2 id="deck-heading" className="rfb-h2">Everyone who stood in 2022</h2>
          <p className="rfb-note">{seat.count} candidates, the same card for each. Swipe, or use the arrows. Flip a card for the rest of its record.</p>
          <DeckB candidates={candidates} nota={seat.nota} />
        </section>

        <section className="rfb-section" aria-labelledby="share-heading">
          <h2 id="share-heading" className="rfb-h2">Share this seat</h2>
          <div className="rfb-storycard" role="img" aria-label={`Story image for ${seat.name}`}>
            <span className="rfb-seat-no">{seat.number}</span>
            <b>{seat.name} was decided by {num(seat.margin)} votes</b>
            <p>{seat.count} candidates stood. {of100} of every 100 voters turned up.</p>
            <small>Goa 2022 · Source: ECI · votebetter</small>
          </div>
          <p className="rfb-src">Source: {source.authority}, <a href={source.url}>{source.title}</a>. Captured {source.capturedAt}.</p>
        </section>
      </main>
    </>
  );
}
