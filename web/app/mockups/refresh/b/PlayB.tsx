import Link from "next/link";

const STAMPS = ["Find your tile", "Open a board", "Read one result", "Open one source", "Share one card"];

// One plain fact to open a board with, and the stamps a reader collects. The stamps are about what was learned:
// nothing scores a politician, and progress stays in the browser.
export default function PlayB({ gaps, source }: { gaps: { larger: number; known: number }; source: { url: string } }) {
  return (
    <>
      <section className="rfb-card violet w3" aria-labelledby="gap-heading">
        <p className="rfb-label">Who didn&apos;t vote</p>
        <h3 id="gap-heading" style={{ marginTop: 6 }}>In {gaps.larger} of {gaps.known} Goa seats in 2022, more people didn&apos;t vote than the votes that decided the seat.</h3>
        <p><Link href="/elections/goa-assembly-2027?show=gap" style={{ textDecoration: "underline", fontWeight: 800 }}>See them on the board</Link></p>
        <p style={{ fontSize: ".78rem" }}>People on the voter list, which can include people who have died or moved away. Source: <a href={source.url} style={{ textDecoration: "underline" }}>ECI, Goa 2022 report 10</a>.</p>
      </section>
      <section className="rfb-card w3" id="play" aria-labelledby="passport-heading">
        <p className="rfb-label">Your passport</p>
        <h3 id="passport-heading" style={{ marginTop: 6 }}>0 of 5 stamps</h3>
        <ul className="rfb-stamps">
          {STAMPS.map((stamp) => <li key={stamp} data-done={false}><i aria-hidden="true">✓</i>{stamp}<span className="rf-sr">, not yet</span></li>)}
        </ul>
        <p style={{ fontSize: ".78rem", color: "var(--soft)" }}>Stamps are for things you learned. They stay in this browser.</p>
      </section>
    </>
  );
}
