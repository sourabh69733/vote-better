"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { MockSeat } from "../data";
import { num, onColor } from "../util";

type Lens = "won" | "close" | "turnout" | "count";
const LENSES: [Lens, string][] = [["won", "Who won"], ["close", "How close"], ["turnout", "Turnout"], ["count", "Candidates"]];
// One violet, five steps. It is the site's own colour, so it never reads as a party.
const STEPS = ["#efe9fd", "#cdbdf6", "#a68bec", "#7d55dd", "#4b269f"];

// A state as a board of equal tiles, one per seat. The lens recolours the same board. On counting day a
// tile is hatched until ECI declares it, then flips to its winner: no leads are ever shown.
export default function BoardB({ seats }: { seats: MockSeat[] }) {
  const [lens, setLens] = useState<Lens>("won");
  const [picked, setPicked] = useState<string>("11-panaji");
  const [counting, setCounting] = useState(false);
  const [declared, setDeclared] = useState(0);
  const [playing, setPlaying] = useState(false);
  const order = useMemo(() => [...seats].sort((a, b) => ((a.number * 17) % 41) - ((b.number * 17) % 41)).map((seat) => seat.slug), [seats]);
  const byMargin = useMemo(() => [...seats].sort((a, b) => a.margin - b.margin), [seats]);

  // The replay stops by itself at the last seat: it only runs while seats are left.
  const running = playing && declared < seats.length;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setDeclared((count) => count + 1), 420);
    return () => clearInterval(timer);
  }, [running]);

  const isOut = (seat: MockSeat) => !counting || order.indexOf(seat.slug) < declared;
  const done = seats.filter(isOut);
  const tally = new Map<string, { code: string; color: string; seats: number }>();
  for (const seat of done) {
    const entry = tally.get(seat.winner.party) ?? { code: seat.winner.party, color: seat.winner.color, seats: 0 };
    entry.seats += 1;
    tally.set(seat.winner.party, entry);
  }
  const parties = [...tally.values()].sort((a, b) => b.seats - a.seats || a.code.localeCompare(b.code));

  // Five equal groups for a scale lens, so a few extreme seats do not wash out the rest.
  const stepOf = (seat: MockSeat) => {
    const value = (item: MockSeat) => (lens === "close" ? -item.margin : lens === "turnout" ? item.turnout : item.count);
    const below = seats.filter((item) => value(item) < value(seat)).length;
    return Math.min(4, Math.floor((below / seats.length) * 5));
  };
  const look = (seat: MockSeat) => {
    if (!isOut(seat)) return { text: "Counting" };
    if (lens === "won") return { c: seat.winner.color, t: onColor(seat.winner.color), text: seat.winner.party };
    const c = STEPS[stepOf(seat)];
    const text = lens === "close" ? num(seat.margin) : lens === "turnout" ? `${seat.turnout.toFixed(0)}%` : String(seat.count);
    return { c, t: onColor(c), text };
  };
  const seat = seats.find((item) => item.slug === picked) ?? seats[0];
  const areas = [...new Set(seats.map((item) => item.area))];
  const tallest = Math.sqrt(byMargin.at(-1)!.margin);

  return (
    <>
      <div className="rfb-lens" role="group" aria-label="Colour the board by">
        {LENSES.map(([key, label]) => <button key={key} type="button" aria-pressed={lens === key} disabled={counting && key !== "won"} onClick={() => setLens(key)}>{label}</button>)}
        <button type="button" aria-pressed={counting} onClick={() => { setCounting(!counting); setDeclared(0); setPlaying(false); setLens("won"); }}>Counting day demo</button>
      </div>
      {counting && (
        <p className="rfb-note">
          A replay of 2022 in a made-up order. A tile stays hatched until its seat is declared, then flips. Leads are never shown.{" "}
          <span style={{ display: "inline-flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
            <button type="button" className="rfb-btn lime" disabled={declared >= seats.length} onClick={() => setDeclared((count) => count + 1)}>Declare next seat</button>
            <button type="button" className="rfb-btn light" disabled={declared >= seats.length} onClick={() => setPlaying((value) => !value)}>{running ? "Pause" : "Play"}</button>
          </span>
        </p>
      )}
      <div className="rfb-legend" aria-live="polite">
        {lens === "won" ? (
          <>
            {counting && <b>Declared {done.length} of {seats.length}</b>}
            {parties.map((party) => <span key={party.code}><i style={{ ["--c" as string]: party.color }} />{party.code} {party.seats}</span>)}
          </>
        ) : (
          <>
            <span>{lens === "close" ? "Wide win" : lens === "turnout" ? "Fewer voted" : "Fewer stood"}</span>
            <span aria-hidden="true">{STEPS.map((step) => <i key={step} style={{ ["--c" as string]: step }} />)}</span>
            <span>{lens === "close" ? "Close fight" : lens === "turnout" ? "More voted" : "More stood"}</span>
          </>
        )}
      </div>
      {lens === "won" && (
        <>
          <div className="rfb-tally" role="img" aria-label={`Seats won: ${parties.map((party) => `${party.code} ${party.seats}`).join(", ")}. 21 of 40 is a majority.`}>
            {parties.map((party) => <i key={party.code} style={{ width: `${(party.seats / seats.length) * 100}%`, ["--c" as string]: party.color }} />)}
          </div>
          <p className="rfb-note" style={{ marginTop: 4 }}>The dashed line is 21 seats, a majority of 40.</p>
        </>
      )}
      <div className="rfb-layout">
        <div>
          {areas.map((area) => (
            <section key={area} aria-label={`${area} seats`}>
              <h3 className="rfb-area">{area}</h3>
              <div className="rfb-tiles">
                {seats.filter((item) => item.area === area).map((item) => {
                  const tile = look(item);
                  return (
                    <button key={item.slug} type="button" className="rfb-tile" aria-pressed={picked === item.slug} data-state={isOut(item) ? "declared" : "counting"}
                      data-again={item.votedAgain !== null} data-fresh={counting && order.indexOf(item.slug) === declared - 1}
                      style={{ ["--c" as string]: tile.c, ["--t" as string]: tile.t }} onClick={() => setPicked(item.slug)}>
                      <span className="n">{item.number}</span>
                      <span className="name">{item.name}</span>
                      <span className="v" data-long={tile.text.length > 6}>{tile.text}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
          <p className="rfb-note">Tiles are in seat-number order, grouped by Lok Sabha seat. This is not a map. A violet dot marks a seat that has voted again since 2022.</p>
        </div>
        <aside className="rfb-sheet" aria-live="polite" aria-label="The seat you picked">
          <div className="rfb-card">
            <p className="rfb-label">Seat {seat.number} · {seat.area}</p>
            <h3 style={{ fontSize: "1.4rem" }}>{seat.name}</h3>
            {isOut(seat) ? (
              <>
                <p className="rfb-chip"><i style={{ ["--c" as string]: seat.winner.color }} />{seat.winner.name} · {seat.winner.party}</p>
                <dl>
                  <div><dt>Won by</dt><dd>{num(seat.margin)}</dd></div>
                  <div><dt>Turnout</dt><dd>{seat.turnout.toFixed(1)}%</dd></div>
                  <div><dt>Stood</dt><dd>{seat.count}</dd></div>
                </dl>
              </>
            ) : <p>Counting. Nothing shows here until ECI declares the seat.</p>}
            <p className="go"><Link href={`/mockups/refresh/b/seat/${seat.slug}`} className="rfb-btn">Open<span className="rf-sr"> {seat.name}</span> <span aria-hidden="true">→</span></Link></p>
          </div>
        </aside>
      </div>
      {!counting && (
        <section className="rfb-section" aria-labelledby="strip-heading">
          <h2 id="strip-heading" className="rfb-h2">How close was each seat?</h2>
          <p className="rfb-note">One bar per seat, the closest on the left. Tap a bar to pick that seat. {seat.name} was won by {num(seat.margin)} votes.</p>
          <div className="rfb-strip">
            {byMargin.map((item) => (
              <button key={item.slug} type="button" data-on={item.slug === picked} aria-label={`${item.name}, won by ${num(item.margin)} votes`} aria-pressed={item.slug === picked}
                style={{ ["--h" as string]: `${Math.max(6, (Math.sqrt(item.margin) / tallest) * 100)}%` }} onClick={() => setPicked(item.slug)} />
            ))}
          </div>
          <div className="rfb-strip-ends"><span>{byMargin[0].name}, {num(byMargin[0].margin)} votes</span><span>{byMargin.at(-1)!.name}, {num(byMargin.at(-1)!.margin)}</span></div>
        </section>
      )}
    </>
  );
}
