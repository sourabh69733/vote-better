import Link from "next/link";
import MockBar from "../MockBar";
import { devOnly, goaSeats, goaSource, monthLabel, rounds2027 } from "../data";
import PlayB from "./PlayB";
import { requireResults } from "@/lib/results";
import { countLargerGaps } from "@/lib/turnout-gap";

export default function HomeScreenB() {
  devOnly();
  const rounds = rounds2027();
  const total = rounds.reduce((sum, round) => sum + round.seats, 0);
  return (
    <>
      <MockBar direction="b" screen="home" />
      <main className="rfb-wrap">
        <p className="rfb-eyebrow">{rounds.length} states · {total} seats · early 2027</p>
        <h1 className="rfb-h1">Every seat is a tile. <mark>Find yours.</mark></h1>
        <p className="rfb-lead">Pick your state, tap your seat, and see who stood there, who won and by how much. Each number opens the official record it came from.</p>
        <div className="rfb-bento">
          <section className="rfb-card w4" aria-labelledby="boards-heading">
            <p className="rfb-label">Where do you live?</p>
            <h2 id="boards-heading" className="rfb-h2" style={{ marginTop: 4 }}>Five boards for 2027</h2>
            <p className="rfb-note">One square is one seat, coloured by the party that won it in 2022. Polling dates are not announced yet.</p>
            <div className="rfb-minis">
              {rounds.map((round) => {
                const body = (
                  <>
                    <span className="rfb-mini-head"><b>{round.state}</b><span>{round.seats} seats · term ends {monthLabel(round.termEnds)}</span></span>
                    <span className={`rfb-specks ${round.seats > 150 ? "tiny" : ""}`} role="img"
                      aria-label={`2022: ${round.last.slice(0, 4).map((party) => `${party.code} ${party.seats}`).join(", ")}`}>
                      {round.last.flatMap((party) => Array.from({ length: party.seats }, (_, index) => <i key={`${party.code}-${index}`} style={{ ["--c" as string]: party.color }} />))}
                    </span>
                  </>
                );
                return round.state === "Goa"
                  ? <Link key={round.id} href="/mockups/refresh/b/election" className="rfb-mini">{body}</Link>
                  : <div key={round.id} className="rfb-mini" title="Only Goa opens in this mockup">{body}</div>;
              })}
            </div>
            <p className="rfb-src">Only Goa opens in this mockup. Seats won: ECI statistical reports, 2022. Term ends: <a href={rounds[0].source.url}>{rounds[0].source.title}</a>, {rounds[0].source.publisher}.</p>
          </section>
          <section className="rfb-card lime w2" aria-labelledby="how-heading">
            <p className="rfb-label">How it works</p>
            <h3 id="how-heading" style={{ marginTop: 6 }}>Three taps to your ballot</h3>
            <ol style={{ marginTop: 10, display: "grid", gap: 10, fontWeight: 700, fontSize: ".95rem" }}>
              <li>1. Pick your state&apos;s board</li>
              <li>2. Tap your seat&apos;s tile</li>
              <li>3. Swipe through everyone who stood</li>
            </ol>
            <p style={{ marginTop: 14 }}><Link href="/mockups/refresh/b/election" className="rfb-btn">Open the Goa board <span aria-hidden="true">→</span></Link></p>
          </section>
          <PlayB gaps={countLargerGaps(requireResults("goa-assembly-2022").seats)} source={{ url: goaSource().url }} />
          <section className="rfb-card dark w2"><h3>Every number has a source</h3><p>Tap it to open the official record.</p></section>
          <section className="rfb-card w2"><h3>Same card for everyone</h3><p>Every candidate gets the same fields in the same order.</p></section>
          <section className="rfb-card w2"><h3>No scores, no ratings</h3><p>We show the records. Deciding is your call.</p></section>
        </div>
      </main>
    </>
  );
}
