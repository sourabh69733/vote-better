import Link from "next/link";
import { notFound } from "next/navigation";
import MockBar from "../../../MockBar";
import { devOnly, goaCandidates, goaSeats, goaSource, num, ordinal } from "../../../data";
import DeckC from "../../DeckC";
import { ShareC } from "../../PartsC";

export default async function SeatScreenC({ params }: { params: Promise<{ seat: string }> }) {
  devOnly();
  const { seat: slug } = await params;
  const seats = goaSeats();
  const seat = seats.find((item) => item.slug === slug);
  if (!seat) notFound();
  const candidates = goaCandidates(slug);
  const source = goaSource();
  const next = seats.find((item) => item.number === seat.number + 1) ?? seats[0];
  const of100 = Math.round(seat.turnout);
  const top = candidates[0].votes;
  const cite = <p className="rfc-src">Source: {source.authority}, <a href={source.url}>{source.title}</a>. Captured {source.capturedAt}.</p>;
  return (
    <>
      <MockBar direction="c" screen="seat" />
      <DeckC home="/mockups/refresh/c">
        <section className="rfc-card ink" aria-labelledby="c-seat-1">
          <div>
            <p className="rfc-kicker">Goa 2022 · seat {seat.number} · {seat.area}</p>
            <h1 id="c-seat-1" className="rfc-title">{seat.name} was decided by</h1>
            <p className="rfc-huge">{num(seat.margin)}</p>
            <p className="rfc-title" style={{ fontSize: "clamp(1.5rem, 6.5vw, 2.6rem)", marginTop: 6 }}>votes.</p>
            <p className="rfc-text">The {ordinal(seat.marginRank)} closest of Goa&apos;s 40 seats. Scroll for who stood, who won and how many voted.</p>
            {seat.votedAgain && <p className="rfc-text"><b>This seat voted again in a bye-election counted on {seat.votedAgain.countedOn},</b> so the MLA may have changed. That result is not on this site yet.</p>}
            {cite}
          </div>
        </section>
        <section className="rfc-card cream" aria-labelledby="c-seat-2">
          <div>
            <p className="rfc-kicker">The top two</p>
            <h2 id="c-seat-2" className="rfc-title" style={{ fontSize: "clamp(1.8rem, 8vw, 3.2rem)" }}>How it finished.</h2>
            <div className="rfc-race">
              {candidates.slice(0, 2).map((candidate) => (
                <div key={candidate.slug}>
                  <b>{candidate.name}</b>
                  <small>{candidate.partyName} · {candidate.share}% of valid votes</small>
                  <div className="rfc-track"><i style={{ width: `${(candidate.votes / top) * 78}%`, ["--c" as string]: candidate.color }} /><span>{num(candidate.votes)}</span></div>
                </div>
              ))}
            </div>
            <ShareC what={`How ${seat.name} finished`} />
            {cite}
          </div>
        </section>
        <section className="rfc-card cream" aria-labelledby="c-seat-3" style={{ justifyContent: "flex-start" }}>
          <div>
            <p className="rfc-kicker">The whole ballot</p>
            <h2 id="c-seat-3" className="rfc-title" style={{ fontSize: "clamp(1.8rem, 8vw, 3.2rem)" }}>{seat.count} people stood.</h2>
            <ol className="rfc-list">
              {candidates.map((candidate) => (
                <li key={candidate.slug}>
                  <b>{candidate.name}</b><span>{num(candidate.votes)}</span>
                  <small><i style={{ ["--c" as string]: candidate.color }} />{candidate.partyName}{candidate.symbol ? ` · ${candidate.symbol}` : ""}</small><small style={{ justifyContent: "flex-end" }}>{candidate.share}%</small>
                  <div className="bar" aria-hidden="true"><i style={{ width: `${candidate.share}%`, ["--c" as string]: candidate.color }} /></div>
                </li>
              ))}
              <li><b>None of the above (NOTA)</b><span>{num(seat.nota)}</span></li>
            </ol>
            <p className="rfc-text">The same four facts for everyone: name, party, votes and share. Declared assets and cases are not collected yet.</p>
            {cite}
          </div>
        </section>
        <section className="rfc-card lime" aria-labelledby="c-seat-4">
          <div>
            <p className="rfc-kicker">Turnout</p>
            <h2 id="c-seat-4" className="rfc-title">{of100} of every 100 voters turned up.</h2>
            <div className="rfc-hundred" role="img" aria-label={`${of100} of 100`}>{Array.from({ length: 100 }, (_, index) => <i key={index} data-on={index < of100} />)}</div>
            <p className="rfc-text"><b>{num(seat.polled)}</b> of {num(seat.electors)} voters, {seat.turnout.toFixed(1)}%.</p>
            <ShareC what={`${of100} of every 100 voted in ${seat.name}`} />
            {cite}
          </div>
        </section>
        <section className="rfc-card violet" aria-labelledby="c-seat-5">
          <div>
            <p className="rfc-kicker">2027</p>
            <h2 id="c-seat-5" className="rfc-title">Who is standing this time?</h2>
            <p><span className="rfc-stamp">Not out yet</span></p>
            <p className="rfc-text">The list appears here in ballot order, with the same fields for each candidate, once nominations close. Sharing it pauses for the 48 hours before voting ends.</p>
            <div className="rfc-row">
              <Link className="rfc-btn" href={`/mockups/refresh/c/seat/${next.slug}`}>Next seat: {next.name} →</Link>
              <Link className="rfc-btn ghost" href="/mockups/refresh/c/election">Back to Goa</Link>
            </div>
          </div>
        </section>
      </DeckC>
    </>
  );
}
