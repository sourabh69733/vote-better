import Link from "next/link";
import { notFound } from "next/navigation";
import MockBar from "../../../MockBar";
import { devOnly, goaCandidates, goaSeats, goaSource, num, ordinal } from "../../../data";
import BallotA from "../../BallotA";

function Slip({ seat }: { seat: ReturnType<typeof goaSeats>[number] }) {
  return (
    <div className="rfa-receipt">
      <b>RESULT SLIP</b><br />
      Goa assembly 2022 · seat {seat.number}<br />
      <b>{seat.name.toUpperCase()}</b>
      <hr />
      Won: {seat.winner.name}<br />
      Party: {seat.winner.partyName}<br />
      Votes: {num(seat.winner.votes)} ({seat.winner.share}%)<br />
      Second: {seat.runnerUp.name}, {num(seat.runnerUp.votes)}
      <hr />
      Margin: <b>{num(seat.margin)} votes</b><br />
      Turnout: {seat.turnout.toFixed(1)}% of {num(seat.electors)}<br />
      Candidates: {seat.count}
      <hr />
      Source: ECI statistical report 10<br />
      votebetter · check it yourself
    </div>
  );
}

export default async function SeatScreenA({ params }: { params: Promise<{ seat: string }> }) {
  devOnly();
  const { seat: slug } = await params;
  const seats = goaSeats();
  const seat = seats.find((item) => item.slug === slug);
  if (!seat) notFound();
  const candidates = goaCandidates(slug);
  const source = goaSource();
  const previous = seats.find((item) => item.number === seat.number - 1);
  const next = seats.find((item) => item.number === seat.number + 1);
  // One dot per vote for a small margin; one dot per ten votes for a large one, and the caption says so.
  const per = seat.margin > 1500 ? 10 : 1;
  const dots = Math.round(seat.margin / per);
  const cols = 44;
  return (
    <>
      <MockBar direction="a" screen="seat" />
      <main className="rfa-wrap">
        <nav className="rfa-crumbs" aria-label="Seats">
          <Link href="/mockups/refresh/a/election">← Goa panel</Link>
          <span>
            {previous && <Link href={`/mockups/refresh/a/seat/${previous.slug}`}>← {previous.name}</Link>}{" "}
            {next && <Link href={`/mockups/refresh/a/seat/${next.slug}`} style={{ marginLeft: 12 }}>{next.name} →</Link>}
          </span>
        </nav>
        <p className="rfa-kicker" style={{ marginTop: 14 }}>Goa · assembly seat {seat.number} · in {seat.area}</p>
        <h1 className="rfa-h1">{seat.name}</h1>

        <section className="rfa-section" aria-labelledby="next-heading">
          <h2 id="next-heading" className="rfa-h2">The 2027 ballot</h2>
          <p className="rfa-hatch" style={{ marginTop: 12 }}>
            <strong>Not printed yet.</strong> Candidates appear here, in ballot order and with the same fields for each, once nominations close. Sharing this list pauses for the 48 hours before voting ends.
          </p>
        </section>

        <section className="rfa-section" aria-labelledby="last-heading">
          <h2 id="last-heading" className="rfa-h2">The 2022 ballot</h2>
          <p className="rfa-note">Everyone who stood here last time. Press a button to open that candidate&apos;s record. It does not vote and nothing is counted.</p>
          {seat.votedAgain && <p className="rfa-hatch" style={{ marginTop: 12 }}><strong>This seat voted again in a bye-election counted on {seat.votedAgain.countedOn}.</strong> The MLA may have changed. That result is not on this site yet.</p>}
          <BallotA candidates={candidates} nota={seat.nota} source={source} />
        </section>

        <section className="rfa-section" aria-labelledby="slip-heading">
          <h2 id="slip-heading" className="rfa-h2">How it ended</h2>
          <div className="rfa-two">
            <div>
              <Slip seat={seat} />
              <details style={{ marginTop: 26 }}>
                <summary className="rfa-btn plain" style={{ display: "inline-flex" }}>Share this slip</summary>
                <div className="rfa-story" role="img" aria-label={`Story image: result slip for ${seat.name}`}><Slip seat={seat} /></div>
                <p className="rfa-note">The same slip, as a 9:16 story image.</p>
              </details>
            </div>
            <div>
              <h3 style={{ fontSize: "1.3rem" }}>{num(seat.margin)} votes decided it</h3>
              <p className="rfa-note">{per === 1 ? "One dot is one vote." : "One dot is ten votes."} It was the {ordinal(seat.marginRank)} closest of Goa&apos;s 40 seats.</p>
              <div className="rfa-dots" role="img" aria-label={`${num(seat.margin)} votes shown as dots`} style={{ ["--cols" as string]: cols }}>
                <div style={{ ["--rows" as string]: Math.floor(dots / cols) }} />
                <div style={{ ["--rows" as string]: 1, ["--cols" as string]: dots % cols }} />
              </div>
              <p className="rfa-src">Source: {source.authority}, <a href={source.url}>{source.title}</a>. Captured {source.capturedAt}. Margin and turnout are calculated from ECI&apos;s figures.</p>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}

