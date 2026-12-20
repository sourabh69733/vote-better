import Link from "next/link";
import { devOnly } from "./data";

const DIRECTIONS = [
  {
    key: "a", name: "Ballot", line: "The site looks like the things you touch on poll day.",
    text: "Paper, stamps and a voting-machine ballot. You fill a voter slip to find your seat, press a button beside a name to open that candidate's record, and take away a printed result slip.",
    face: { background: "#f3efe2", color: "#161616", border: "2px dashed #161616" },
  },
  {
    key: "b", name: "Board", line: "Every seat is a tile. Find yours and open it.",
    text: "A state is a board of equal tiles you can recolour by who won, how close it was or how many voted. Tiles flip over as seats are declared. A seat opens as cards you swipe.",
    face: { background: "#c6f16a", color: "#0f2a20", border: "2px solid #0f2a20" },
  },
  {
    key: "c", name: "Stories", line: "Every page is a short story you scroll, one fact per screen.",
    text: "Full-screen cards with huge type, built the way the Instagram stories already are. You guess a number before it is shown, and any card can be shared as it is.",
    face: { background: "#0f2a20", color: "#f7f6f0", border: "2px solid #0f2a20" },
  },
] as const;

export default function RefreshIndex() {
  devOnly();
  return (
    <div className="rf-index">
      <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-eyebrow">Design refresh · mockups</p>
      <h1 className="mt-2">Three ways Vote Better could look</h1>
      <p>Each direction shows the same three screens so they can be compared fairly: home, the Goa election, and one seat with its candidates. Open them on a phone-sized window first. All figures are the published Goa 2022 results from ECI.</p>
      <div className="rf-index-grid">
        {DIRECTIONS.map((direction) => (
          <section key={direction.key} className="rf-pick" aria-labelledby={`pick-${direction.key}`}>
            <div className="rf-pick-face" style={direction.face}>
              <b id={`pick-${direction.key}`}>{direction.key.toUpperCase()} · {direction.name}</b>
              <span>{direction.line}</span>
            </div>
            <div className="rf-pick-body">
              <p>{direction.text}</p>
              <div className="rf-pick-links">
                <Link href={`/mockups/refresh/${direction.key}`}>Home</Link>
                <Link href={`/mockups/refresh/${direction.key}/election`}>Election</Link>
                <Link href={`/mockups/refresh/${direction.key}/seat/11-panaji`}>Seat</Link>
              </div>
            </div>
          </section>
        ))}
      </div>
      <p className="rf-index-note">
        These are mockups, not the real pages. They answer only on a development server. Only Goa opens; the other states are drawn but not linked.
        The 2027 candidate lists do not exist yet, so seat pages show the 2022 contest and say plainly that the 2027 list is not out.
        The plan is in <code>docs/architecture/design-refresh.md</code>.
      </p>
    </div>
  );
}
